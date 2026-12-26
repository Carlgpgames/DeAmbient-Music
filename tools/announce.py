#!/usr/bin/python3
"""Publish service aliases using the LAN interface's existing Avahi daemon."""
import argparse
import ipaddress
import socket
import dbus
from dbus.mainloop.glib import DBusGMainLoop
from gi.repository import GLib

parser = argparse.ArgumentParser()
parser.add_argument('interface')
parser.add_argument('address', type=ipaddress.IPv4Address)
parser.add_argument('services', nargs='+', choices=['art', 'ma'])
args = parser.parse_args()
if not args.address.is_private or args.address.is_loopback:
    parser.error('Use a private LAN address')
DBusGMainLoop(set_as_default=True)
bus = dbus.SystemBus()
service = 'org.freedesktop.Avahi'
avahi = dbus.Interface(bus.get_object(service, '/'), service+'.Server')
group = dbus.Interface(bus.get_object(service, avahi.EntryGroupNew()), service+'.EntryGroup')
loop = GLib.MainLoop()


def changed(state, error):
    if state in (3, 4):  # collision or failure
        loop.quit()


group.connect_to_signal('StateChanged', changed)
bus.watch_name_owner(service, lambda owner: None if owner else loop.quit())
for kind in set(args.services):
    # Publish IPv4 A records only. Keep the original hostname and PTR record intact.
    group.AddRecord(socket.if_nametoindex(args.interface), 0, 1, 'deambient-'+kind+'.local',
                    1, 1, 120, dbus.ByteArray(args.address.packed))
group.Commit()
loop.run()
raise SystemExit(1)

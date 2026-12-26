FROM python:3.12-slim
RUN pip install --no-cache-dir --disable-pip-version-check aiohttp==3.14.5
COPY server.py spotify.py dlna.py /
CMD ["python", "-B", "/server.py"]

FROM python:3.12-slim
WORKDIR /app
RUN adduser --disabled-password --gecos "" auditor
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
USER auditor
EXPOSE 8091
HEALTHCHECK --interval=20s --timeout=4s --retries=3 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8091/health')" || exit 1
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8091"]

FROM python:3.13-slim
WORKDIR /srv
COPY app/requirements.txt app/requirements.txt
RUN pip install --no-cache-dir -r app/requirements.txt
COPY . .
RUN useradd -r -u 1000 f9 && mkdir -p /data && chown f9 /data
USER f9
ENV DATA_DIR=/data
EXPOSE 8080
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]

# 🚀 OpenVidu Webhook 설정 가이드

## 📋 핵심 개념

OpenVidu가 하나의 엔드포인트로 보내는 Webhook을 Nginx Mirror 기능으로 Prod와 Dev 양쪽으로 동시 전달합니다.

```
OpenVidu → /api/webhook → Nginx → Prod WAS (응답 반환)
                              └─→ Dev WAS (Mirror, 응답 무시)
```

---

## 🚀 서버 설정 (순서대로 실행)

### 1. OpenVidu Webhook 활성화
```bash
sudo nano /opt/openvidu/.env
```

**수정**:
```bash
OPENVIDU_WEBHOOK=true
OPENVIDU_WEBHOOK_ENDPOINT=https://i14e207.p.ssafy.io/api/webhook
```

저장: `Ctrl+O` → `Enter` → `Ctrl+X`

---

### 2. Nginx 설정 적용
```bash
cd ~/S14P11E207
git pull origin main

# 설정 복사
docker cp infra/nginx-proxy/nginx.conf nginx-proxy:/etc/nginx/nginx.conf

# 문법 검사
docker exec nginx-proxy nginx -t

# 리로드
docker exec nginx-proxy nginx -s reload
```

---

### 3. OpenVidu 재시작
```bash
cd /opt/openvidu
sudo ./openvidu restart
```

⏱️ 약 30초 대기

---

## 🧪 테스트

**터미널 1**:
```bash
docker logs -f prod-was-blue | grep "Webhook"
```

**터미널 2**:
```bash
docker logs -f dev-was | grep "Webhook"
```

**터미널 3**:
```bash
curl -X POST http://i14e207.p.ssafy.io/api/webhook \
  -H "Content-Type: application/json" \
  -d '{"event":"test","timestamp":1234567890}'
```

**예상**: 터미널 1과 2 양쪽 모두 로그 출력 ✅

---

## ✅ 확인

```bash
# 1. OpenVidu 설정 확인
cat /opt/openvidu/.env | grep WEBHOOK

# 2. 프론트엔드에서 방 생성
# 3. 양쪽 WAS 로그 확인
```

---

**작성일**: 2026-02-03


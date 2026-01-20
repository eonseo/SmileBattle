from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
import cv2
import numpy as np

from api.schemas.common import success_response, error_response
from api.schemas.analyze import Base64Request
from api.services.model_service import model_service

router = APIRouter()


@router.post("/analyze/image")
async def analyze_image(
    image: UploadFile = File(...),
    threshold: Optional[float] = Form(0.18),
    return_faces: Optional[bool] = Form(False)
):
    """이미지 파일에서 웃음/감정 분석"""
    if not model_service.is_loaded():
        raise HTTPException(status_code=500, detail=error_response("MODEL_ERROR", "모델이 로드되지 않았습니다"))

    # 이미지 읽기
    try:
        contents = await image.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise HTTPException(status_code=400, detail=error_response("INVALID_IMAGE", "유효하지 않은 이미지 형식입니다"))
    except Exception as e:
        raise HTTPException(status_code=400, detail=error_response("INVALID_IMAGE", f"이미지 읽기 실패: {str(e)}"))

    # 분석
    try:
        result = model_service.analyze_image(img, threshold, return_faces)

        if result["total_faces"] == 0:
            raise HTTPException(status_code=400, detail=error_response("NO_FACE_DETECTED", "얼굴이 탐지되지 않았습니다"))

        return success_response(result)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=error_response("MODEL_ERROR", f"분석 실패: {str(e)}"))


@router.post("/analyze/base64")
async def analyze_base64(request: Base64Request):
    """Base64 인코딩된 이미지에서 웃음/감정 분석"""
    if not model_service.is_loaded():
        raise HTTPException(status_code=500, detail=error_response("MODEL_ERROR", "모델이 로드되지 않았습니다"))

    # 이미지 디코딩
    try:
        img = model_service.decode_base64_image(request.image)

        if img is None:
            raise HTTPException(status_code=400, detail=error_response("INVALID_IMAGE", "유효하지 않은 이미지 형식입니다"))
    except Exception as e:
        raise HTTPException(status_code=400, detail=error_response("INVALID_IMAGE", f"Base64 디코딩 실패: {str(e)}"))

    # 분석
    try:
        result = model_service.analyze_image(img, request.threshold, request.return_faces)

        if result["total_faces"] == 0:
            raise HTTPException(status_code=400, detail=error_response("NO_FACE_DETECTED", "얼굴이 탐지되지 않았습니다"))

        return success_response(result)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=error_response("MODEL_ERROR", f"분석 실패: {str(e)}"))

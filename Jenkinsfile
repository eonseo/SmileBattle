pipeline {
    agent any

    environment {
        // 공통 환경변수
        PROJECT_NAME = "smile-battle"
        DOCKER_REGISTRY = "REGISTRY_URL_HERE" // 필요시 설정
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Prepare') {
            steps {
                script {
                    // Gradlew 실행 권한 부여
                    if (isUnix()) {
                        sh "chmod +x backend/gradlew"
                    }
                }
            }
        }

        // ====================================================================
        // Develop Branch Pipeline
        // ====================================================================
        stage('Develop Pipeline') {
            when {
                branch 'develop'
            }
            stages {
                stage('Build (Dev)') {
                    steps {
                        dir('backend') {
                            // Dev 프로파일로 빌드 (테스트 포함)
                            sh "./gradlew clean build -Pprofile=dev"
                        }
                    }
                }
                
                stage('Deploy (Dev)') {
                    steps {
                        script {
                            // dev-net 네트워크 기반 배포
                            // Makefile의 dev-app-up 타겟 활용 가능 여부 확인 필요
                            // 여기서는 docker compose 직접 호출 예시
                            dir('backend') {
                                sh "docker compose -f docker-compose.dev.yml down || true"
                                sh "docker compose -f docker-compose.dev.yml up -d --build"
                            }
                        }
                    }
                }
            }
        }

        // ====================================================================
        // Production Branch Pipeline (Main)
        // ====================================================================
        stage('Production Pipeline') {
            when {
                branch 'main'
            }
            stages {
                stage('Build (Prod)') {
                    steps {
                        dir('backend') {
                            // Prod 프로파일로 빌드
                            sh "./gradlew clean build -Pprofile=prod -x test"
                        }
                    }
                }

                stage('Deploy (Prod - Blue/Green)') {
                    steps {
                        script {
                            // Makefile의 배포 스크립트 활용
                            // make deploy-prod (Blue/Green 로직 포함)
                            // Jenkins Agent가 호스트의 connect 되어 있으므로 make 명령 실행 가능
                            // 단, make가 설치되어 있어야 함. 없다면 쉘 스크립트 직접 호출.

                            // 1. 현재 Active 환경 확인 (Blue/Green)
                            // 2. New 환경 배포
                            // 3. Health Check
                            // 4. Traffic Switch
                            
                            // 예시: deploy-blue.sh 또는 deploy-green.sh 호출 로직 가정을 위해 
                            // Makefile 명령어를 사용하는 것이 가장 깔끔함.
                            // Jenkins 컨테이너 내부에는 make가 없을 수 있으므로 설치하거나 쉘 직접 실행.
                            
                            // 여기서는 인프라에 정의된 Makefile을 사용한다고 가정 (Docker in Docker)
                            // Makefile이 프로젝트 루트에 존재함.
                            
                            sh "make deploy-prod" 
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            // 워크스페이스 정리
            cleanWs()
        }
        success {
            echo "Pipeline succeeded!"
            // 슬랙/디스코드 알림 추가 가능
        }
        failure {
            echo "Pipeline failed!"
        }
    }
}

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
                            dir('backend') {
                                // Jenkins Secret File에서 .env.dev 복원
                                withCredentials([file(credentialsId: 'env-dev', variable: 'ENV_FILE')]) {
                                    sh 'cp $ENV_FILE ../.env.dev'
                                }

                                // dev-net 네트워크 기반 배포
                                // Makefile의 dev-app-up 타겟 활용 가능 여부 확인 필요
                                // 여기서는 docker compose 직접 호출 예시
                                sh "docker compose -f docker-compose.dev.yml down || true"
                                sh "docker compose --env-file ../.env.dev -f docker-compose.dev.yml up -d --build"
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

                stage('Deploy Frontend') {
                    steps {
                        script {
                            // Jenkins Secret File에서 .env.prod 복원
                            withCredentials([file(credentialsId: 'env-prod', variable: 'ENV_FILE')]) {
                                sh 'cp $ENV_FILE .env.prod'
                            }
                            
                            // Frontend 배포 (Env 주입 포함)
                            sh "make deploy-frontend"
                        }
                    }
                }

                stage('Deploy Backend (Blue/Green)') {
                    steps {
                        script {
                            // Jenkins Secret File에서 .env.prod 복원
                            withCredentials([file(credentialsId: 'env-prod', variable: 'ENV_FILE')]) {
                                sh 'cp $ENV_FILE .env.prod'
                            }

                            // Backend Blue/Green 자동 배포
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

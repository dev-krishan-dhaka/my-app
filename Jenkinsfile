pipeline {
    agent any

    environment {
        FRONTEND_IMAGE = 'my-app-frontend'
        BACKEND_IMAGE  = 'my-app-backend'
    }

    stages {

        // ─── STAGE 1: GitLeaks ─────────────────────────
        stage('GitLeaks - Secret Scan') {
            steps {
                sh '''
                    echo "========================================="
                    echo "  GITLEAKS - SECRET DETECTION SCAN"
                    echo "========================================="

                    gitleaks detect \
                        --source=. \
                        --report-format=json \
                        --report-path=gitleaks-report.json \
                        --exit-code=0 \
                        --verbose || true

                    echo ""
                    python3 << 'PYEOF'
import json
try:
    with open('gitleaks-report.json') as f:
        data = json.load(f)
    leaks = data if isinstance(data, list) else []
    print(f"Total secrets found: {len(leaks)}")
    if leaks:
        print("=========================================")
        print("WARNING: SECRETS DETECTED IN YOUR CODE!")
        print("=========================================")
        for i, leak in enumerate(leaks, 1):
            print(f"--- Secret #{i} ---")
            print(f"  Rule   : {leak.get('RuleID', 'Unknown')}")
            print(f"  File   : {leak.get('File', 'Unknown')}")
            print(f"  Line   : {leak.get('StartLine', 'Unknown')}")
            print(f"  Author : {leak.get('Author', 'Unknown')}")
            print(f"  Date   : {str(leak.get('Date', 'Unknown'))[:10]}")
            print()
    else:
        print("✅ No secrets detected - Code is clean!")
except Exception as e:
    print(f"Could not parse report: {e}")
PYEOF
                '''
            }
            post {
                always {
                    archiveArtifacts(
                        artifacts: 'gitleaks-report.json',
                        allowEmptyArchive: true,
                        fingerprint: true
                    )
                }
            }
        }

        // ─── STAGE 2: Build ────────────────────────────
        stage('Build Backend') {
            steps {
                dir('backend') {
                    sh 'docker build --no-cache -t $BACKEND_IMAGE .'
                }
                echo '✅ Backend image built'
            }
        }

        stage('Build Frontend') {
            steps {
                dir('frontend') {
                    sh 'docker build --no-cache -t $FRONTEND_IMAGE .'
                }
                echo '✅ Frontend image built'
            }
        }

        // ─── STAGE 3: Semgrep Code Scan ────────────────
        stage('Semgrep - Code Security Scan') {
            steps {
                sh '''
                    echo "========================================="
                    echo "  SEMGREP - CODE SECURITY SCAN (SAST)"
                    echo "========================================="

                    # Scan backend code
                    echo "--- Scanning Backend Code ---"
                    semgrep scan \
                        --config=auto \
                        --json \
                        --output=semgrep-backend.json \
                        ./backend \
                        --severity=ERROR \
                        --quiet || true

                    # Scan frontend code
                    echo "--- Scanning Frontend Code ---"
                    semgrep scan \
                        --config=auto \
                        --json \
                        --output=semgrep-frontend.json \
                        ./frontend/src \
                        --severity=ERROR \
                        --quiet || true

                    echo ""
                    python3 << 'PYEOF'
import json, sys

total_high = 0

for label, path in [('Backend', 'semgrep-backend.json'),
                    ('Frontend', 'semgrep-frontend.json')]:
    try:
        with open(path) as f:
            data = json.load(f)
        results = data.get('results', [])
        errors  = data.get('errors', [])
        high    = [r for r in results if r.get('extra',{}).get('severity','').upper() == 'ERROR']
        warn    = [r for r in results if r.get('extra',{}).get('severity','').upper() == 'WARNING']

        print(f"{label} Code Scan Report:")
        print(f"  HIGH/ERROR   : {len(high)}")
        print(f"  WARNING      : {len(warn)}")
        print(f"  TOTAL        : {len(results)}")
        print()

        if high:
            total_high += len(high)
            print(f"  High Severity Issues in {label}:")
            for i, r in enumerate(high[:10], 1):
                extra = r.get('extra', {})
                meta  = extra.get('metadata', {})
                path_ = r.get('path', 'Unknown')
                line  = r.get('start', {}).get('line', 'Unknown')
                msg   = extra.get('message', 'Unknown')[:100]
                cve   = meta.get('cve', 'N/A')
                fix   = meta.get('fix', 'Review and fix manually')
                print(f"  [{i}] File    : {path_}")
                print(f"      Line    : {line}")
                print(f"      Issue   : {msg}")
                print(f"      CVE     : {cve}")
                print(f"      Fix     : {fix}")
                print()
    except Exception as e:
        print(f"Could not parse {label} report: {e}")

print(f"Total HIGH severity code issues: {total_high}")
if total_high > 0:
    print("❌ HIGH severity issues found - blocking deployment!")
    sys.exit(1)
else:
    print("✅ No high severity code issues found!")
PYEOF
                '''
            }
            post {
                always {
                    archiveArtifacts(
                        artifacts: 'semgrep-backend.json, semgrep-frontend.json',
                        allowEmptyArchive: true,
                        fingerprint: true
                    )
                }
            }
        }

        // ─── STAGE 4: Trivy Dependency Scan ────────────
        stage('Trivy - Dependency Scan') {
            steps {
                sh '''
                    echo "========================================="
                    echo "  TRIVY - DEPENDENCY VULNERABILITY SCAN"
                    echo "========================================="

                    # Scan backend dependencies
                    echo "--- Scanning Backend Dependencies ---"
                    trivy fs ./backend \
                        --security-checks vuln \
                        --format json \
                        --output trivy-deps-backend.json \
                        --quiet || true

                    # Scan frontend dependencies
                    echo "--- Scanning Frontend Dependencies ---"
                    trivy fs ./frontend \
                        --security-checks vuln \
                        --format json \
                        --output trivy-deps-frontend.json \
                        --quiet || true

                    echo ""
                    python3 << 'PYEOF'
import json, sys

total_high = 0

for label, path in [('Backend', 'trivy-deps-backend.json'),
                    ('Frontend', 'trivy-deps-frontend.json')]:
    try:
        with open(path) as f:
            data = json.load(f)

        results = data.get('Results', [])
        all_vulns   = []
        high_vulns  = []
        medium_vulns = []
        low_vulns   = []

        for result in results:
            for vuln in result.get('Vulnerabilities') or []:
                sev = vuln.get('Severity', '').upper()
                all_vulns.append(vuln)
                if sev in ['HIGH', 'CRITICAL']:
                    high_vulns.append(vuln)
                elif sev == 'MEDIUM':
                    medium_vulns.append(vuln)
                elif sev == 'LOW':
                    low_vulns.append(vuln)

        print(f"{label} Dependency Report:")
        print(f"  CRITICAL/HIGH : {len(high_vulns)}")
        print(f"  MEDIUM        : {len(medium_vulns)}")
        print(f"  LOW           : {len(low_vulns)}")
        print(f"  TOTAL         : {len(all_vulns)}")
        print()

        if high_vulns:
            total_high += len(high_vulns)
            print(f"  High/Critical Issues in {label}:")
            for i, v in enumerate(high_vulns[:10], 1):
                print(f"  [{i}] Package  : {v.get('PkgName','Unknown')} {v.get('InstalledVersion','')}")
                print(f"      CVE      : {v.get('VulnerabilityID','N/A')}")
                print(f"      Severity : {v.get('Severity','Unknown')}")
                print(f"      Title    : {v.get('Title','Unknown')[:80]}")
                print(f"      Fix      : Upgrade to {v.get('FixedVersion','No fix available')}")
                print()
    except Exception as e:
        print(f"Could not parse {label} dependency report: {e}")

print(f"Total HIGH/CRITICAL dependency vulnerabilities: {total_high}")
if total_high > 0:
    print("❌ HIGH vulnerabilities found in dependencies - blocking deployment!")
    sys.exit(1)
else:
    print("✅ No high severity dependency issues found!")
PYEOF
                '''
            }
            post {
                always {
                    archiveArtifacts(
                        artifacts: 'trivy-deps-backend.json, trivy-deps-frontend.json',
                        allowEmptyArchive: true,
                        fingerprint: true
                    )
                }
            }
        }

        // ─── STAGE 5: Trivy Container Scan ─────────────
        stage('Trivy - Container Scan') {
            steps {
                sh '''
                    echo "========================================="
                    echo "  TRIVY - CONTAINER IMAGE SCAN"
                    echo "========================================="

                    echo "--- Scanning Backend Container ---"
                    trivy image \
                        $BACKEND_IMAGE:latest \
                        --format json \
                        --output trivy-container-backend.json \
                        --quiet || true

                    echo "--- Scanning Frontend Container ---"
                    trivy image \
                        $FRONTEND_IMAGE:latest \
                        --format json \
                        --output trivy-container-frontend.json \
                        --quiet || true

                    echo ""
                    python3 << 'PYEOF'
import json, sys

total_high = 0

for label, path in [('Backend Container', 'trivy-container-backend.json'),
                    ('Frontend Container', 'trivy-container-frontend.json')]:
    try:
        with open(path) as f:
            data = json.load(f)

        results = data.get('Results', [])
        high_vulns   = []
        medium_vulns = []
        low_vulns    = []

        for result in results:
            for vuln in result.get('Vulnerabilities') or []:
                sev = vuln.get('Severity', '').upper()
                if sev in ['HIGH', 'CRITICAL']:
                    high_vulns.append(vuln)
                elif sev == 'MEDIUM':
                    medium_vulns.append(vuln)
                else:
                    low_vulns.append(vuln)

        all_count = len(high_vulns) + len(medium_vulns) + len(low_vulns)
        print(f"{label} Report:")
        print(f"  CRITICAL/HIGH : {len(high_vulns)}")
        print(f"  MEDIUM        : {len(medium_vulns)}")
        print(f"  LOW           : {len(low_vulns)}")
        print(f"  TOTAL         : {all_count}")
        print()

        if high_vulns:
            print(f"  High/Critical Issues:")
            for i, v in enumerate(high_vulns[:5], 1):
                print(f"  [{i}] Package  : {v.get('PkgName','Unknown')}")
                print(f"      CVE      : {v.get('VulnerabilityID','N/A')}")
                print(f"      Severity : {v.get('Severity','Unknown')}")
                print(f"      Title    : {v.get('Title','Unknown')[:80]}")
                print(f"      Fix      : {v.get('FixedVersion','Upgrade base image')}")
                print()
            # Container issues are warnings only - don't block
            print(f"  ⚠️  Container issues found (warning only - not blocking)")
        else:
            print(f"  ✅ No high severity container issues!")
    except Exception as e:
        print(f"Could not parse {label} report: {e}")

# Container scan never blocks deployment
print("Container scan complete - warnings shown but deployment continues")
PYEOF
                '''
            }
            post {
                always {
                    archiveArtifacts(
                        artifacts: 'trivy-container-backend.json, trivy-container-frontend.json',
                        allowEmptyArchive: true,
                        fingerprint: true
                    )
                }
            }
        }

        // ─── STAGE 6: Deploy ───────────────────────────
        stage('Stop Old Containers') {
            steps {
                sh 'docker compose down || true'
                echo '✅ Old containers stopped'
            }
        }

        stage('Deploy') {
            steps {
                withCredentials([
                    string(credentialsId: 'JWT_SECRET', variable: 'JWT_SECRET'),
                    string(credentialsId: 'GROQ_API_KEY', variable: 'REACT_APP_GROQ_API_KEY'),
                    string(credentialsId: 'DB_NAME', variable: 'DB_NAME'),
                    string(credentialsId: 'DB_USER', variable: 'DB_USER'),
                    string(credentialsId: 'DB_PASSWORD', variable: 'DB_PASSWORD')
                ]) {
                    sh '''
                        export JWT_SECRET=$JWT_SECRET
                        export REACT_APP_GROQ_API_KEY=$REACT_APP_GROQ_API_KEY
                        export DB_NAME=$DB_NAME
                        export DB_USER=$DB_USER
                        export DB_PASSWORD=$DB_PASSWORD
                        docker compose up -d --force-recreate --build
                    '''
                }
                echo '✅ Deployed!'
            }
        }

        stage('Cleanup') {
            steps {
                sh 'docker image prune -f'
                sh 'rm -f semgrep-*.json trivy-*.json gitleaks-report.json'
                echo '✅ Cleaned up!'
            }
        }
    }

    post {
        success {
            withCredentials([string(credentialsId: 'TEAMS_WEBHOOK', variable: 'TEAMS_URL')]) {
                sh '''
                    curl -s -H "Content-Type: application/json" -d "{
                      \\"type\\": \\"message\\",
                      \\"attachments\\": [{
                        \\"contentType\\": \\"application/vnd.microsoft.card.adaptive\\",
                        \\"content\\": {
                          \\"type\\": \\"AdaptiveCard\\",
                          \\"version\\": \\"1.4\\",
                          \\"body\\": [
                            {
                              \\"type\\": \\"TextBlock\\",
                              \\"text\\": \\"✅ BUILD SUCCESS\\",
                              \\"weight\\": \\"Bolder\\",
                              \\"size\\": \\"Large\\"
                            },
                            {
                              \\"type\\": \\"FactSet\\",
                              \\"facts\\": [
                                {\\"title\\": \\"Job\\",             \\"value\\": \\"$JOB_NAME\\"},
                                {\\"title\\": \\"Build\\",           \\"value\\": \\"#$BUILD_NUMBER\\"},
                                {\\"title\\": \\"GitLeaks\\",        \\"value\\": \\"✅ Scanned\\"},
                                {\\"title\\": \\"Semgrep Code\\",    \\"value\\": \\"✅ No HIGH issues\\"},
                                {\\"title\\": \\"Trivy Deps\\",      \\"value\\": \\"✅ No HIGH issues\\"},
                                {\\"title\\": \\"Trivy Container\\", \\"value\\": \\"✅ Scanned\\"},
                                {\\"title\\": \\"Status\\",          \\"value\\": \\"App is live!\\"},
                                {\\"title\\": \\"Logs\\",            \\"value\\": \\"$BUILD_URL\\"}
                              ]
                            }
                          ]
                        }
                      }]
                    }" "$TEAMS_URL"
                '''
            }
            echo 'Teams notified - SUCCESS'
        }

        failure {
            withCredentials([string(credentialsId: 'TEAMS_WEBHOOK', variable: 'TEAMS_URL')]) {
                sh '''
                    curl -s -H "Content-Type: application/json" -d "{
                      \\"type\\": \\"message\\",
                      \\"attachments\\": [{
                        \\"contentType\\": \\"application/vnd.microsoft.card.adaptive\\",
                        \\"content\\": {
                          \\"type\\": \\"AdaptiveCard\\",
                          \\"version\\": \\"1.4\\",
                          \\"body\\": [
                            {
                              \\"type\\": \\"TextBlock\\",
                              \\"text\\": \\"❌ BUILD FAILED\\",
                              \\"weight\\": \\"Bolder\\",
                              \\"size\\": \\"Large\\"
                            },
                            {
                              \\"type\\": \\"FactSet\\",
                              \\"facts\\": [
                                {\\"title\\": \\"Job\\",     \\"value\\": \\"$JOB_NAME\\"},
                                {\\"title\\": \\"Build\\",   \\"value\\": \\"#$BUILD_NUMBER\\"},
                                {\\"title\\": \\"Reason\\",  \\"value\\": \\"HIGH security issues found!\\"},
                                {\\"title\\": \\"Action\\",  \\"value\\": \\"Fix issues then redeploy\\"},
                                {\\"title\\": \\"Logs\\",    \\"value\\": \\"$BUILD_URL\\"}
                              ]
                            }
                          ]
                        }
                      }]
                    }" "$TEAMS_URL"
                '''
            }
            echo 'Teams notified - FAILED'
        }
    }
}
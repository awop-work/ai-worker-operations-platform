# review-g2-deploy-linux-runner-boundary 実行Summary

- Task: review-g2-deploy-linux-runner-boundary
- Worker: slot-1
- Attempt: ca37f9e6-4a61-4eb6-bd37-d6ff3dbdddf5
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-05T11:43:47.613Z

## 実行結果

ローカル資料から、Linux amd64 executor 上で同一 job の build・直接 SCP・SSH deploy を維持する方針を確認した。通知、source identity、host key、migration gate は維持できる。一方、Rust の composite action は指定された読取範囲外であり、その内部実装と Linux 動的ライブラリ要件は確定できない。実際の executor、TCP/22 許可元、VPS 互換性も未確認である。

## 変更Path

- なし

## 検証

- 指定範囲の workflow、deployment scripts、README、release contract、deployment tests、要件と Ticket を読み取り: 実施。workflow、テスト、接続、デプロイは実行していない。

## Findings

- 報告（未検証）: 観察: 両 workflow は workflow_dispatch で source_repository と full source_sha を必須とし、任意 target を通知元と照合する。validate → plan → matrix build の順で全 job が self-hosted。build は中央 repository の main に限定され、Production はさらに AWOP_PRODUCTION_DEPLOY_ENABLED=true を要求する。対象 application の SHA は 40 桁、commit の存在、checkout した対象 branch の祖先であることを確認して detached checkout する。Staging は develop、Production は main。参照: .github/workflows/deploy-staging.yml:3, :22, :46, :64, :105、.github/workflows/deploy-production.yml:3, :22, :46, :64, :105、deployment/staging/release.json:7、deployment/production/release.json:7。対象 branch の現行 HEAD と完全一致することまでは要求せず、祖先を許容する。
- 報告（未検証）: 観察: Node 経路は amd64 Bookworm Docker image の Node と npm を固定レイアウト .awop-runtime に複製し、Protocol mirror を mount して npm ci、必要な Prisma validate、SSH preflight、build、tar packaging を行う。両環境とも runtime 準備と preflight は Rust build より前にも実行されるため、Rust 対象でも Linux Node が必要。Rust Control Plane は別の local composite action を呼ぶが、その実装は指定範囲外であり内部の Docker 使用や必要な build tool・動的ライブラリを判定できない。参照: .github/workflows/deploy-staging.yml:118, :140, :156, :175, :225, :255, :289, :397、.github/workflows/deploy-production.yml:118, :134, :153, :172, :222, :252, :286, :394。
- 報告（未検証）: 観察: tar、manifest 生成、SHA-256、SSH/SCP は Docker 固有ではないが、現在の tar は container の /source、/runtime、/release mount と GNU tar、Node/npm の /usr/local 配置を前提とする。manifest は full commit、branch、repository、run ID・attempt と application.tar.gz/service.unit の digest を保持し、SHA256SUMS は archive、unit、manifest を検査する。awop-node は別途 checksum を照合し、展開された Node と一致させる。パッケージは同一 job から VPS へ直接転送され、GitHub artifact の upload/download は使わない。参照: .github/workflows/deploy-staging.yml:289、deployment/staging/README.md:95、deployment/staging/deploy.sh:25、deployment/production/deploy.sh:25。
- 報告（未検証）: 観察: preflight と deploy は指定された known_hosts と StrictHostKeyChecking=yes、専用 key、既定 SSH port 22 を使い、SCP の後に remote script を SSH stdin で実行する。Protocol mirror 取得も GitHub host key を固定する。Staging README は runner の送信元 global IP が KAGOYA Security Group の TCP/22 許可元に必要と明記する。Production の現行許可元、両 VPS の実設定、host key の現況、Linux executor の送信元 IP はローカル資料だけでは不明。参照: deployment/staging/preflight.sh:71、deployment/staging/deploy.sh:98、deployment/production/preflight.sh:71、deployment/production/deploy.sh:98、deployment/staging/README.md:160。
- 報告（未検証）: 観察: preflight は repository、branch、full SHA、run ID・attempt を結び付け、remote 側も検査する。Ticket は設定・migration 検査を build と切替に先行させ、migration、起動、health、migration 再確認の成功後のみ成功記録とする。Rust 初回切替では受付停止・排出も必要。参照: deployment/staging/preflight.sh:33、deployment/production/remote-preflight.sh:44、implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md:73、deployment/staging/README.md:117。
- 報告（未検証）: 提案: 最小変更は両 workflow の build job を、選定済みの信頼できる Linux x86_64 executor に割り当て、同一 job 内の source checkout、preflight、build、package、直接 SCP/SSH、cleanup を維持すること。validate/plan は executor 移行に必須ではない。Linux executor を使うだけなら Docker を Linux 側で継続する選択もあり、Mac の Docker 負荷は除ける。Docker 自体を除去する場合は Node/npm の実際のインストール先から同じ runtime layout を作り、container 内の npm ci・build・tar を host 上で実行し、Protocol の file URL を実際の mirror path に置換し、container cleanup を対応する一時ファイル cleanup に変更する。既存の manifest・checksum・SSH・notification・branch・順序は変更しない。
- 報告（未検証）: 提案の前提: executor は通知された private source と Protocol を既存権限で取得でき、固定 Node version、npm、GNU tar、sha256sum、Git、SSH と Rust action が要求する toolchain を備える必要がある。Linux 上の Node、native npm module、Prisma、Rust binary の CPU と動的 linker・glibc その他共有ライブラリが VPS と互換であることを検証する。Docker image の Bookworm 環境と任意 Linux host が同等とは断定できない。Rust action を含む scope 追加がないため正確な依存一覧は未確認。
- 報告（未検証）: 提案: executor 切替の最低条件は、対象 job が選択できる信頼済み Linux amd64 runner と、各環境の既存の host key・credential・network policy を満たす実際の送信経路が用意されること。hosted runner に固定された許可済み ingress があるとは仮定できず、allowlist 拡張や VPS 設定変更をこのレビューから許可・実施しない。Production の enable gate と Environment の保護も維持する。
- 報告（未検証）: 既存検証: scripts/deployment/workflow-runtime-package.test.ts:45 は Docker を模擬し、runtime 同一性、npm symlink、reserved path 衝突を検査する。scripts/deployment/clean-deploy.test.ts:1342 は runtime 照合、転送失敗 cleanup、deploy gate 等の fixture を持つ。workflow の check:deployment と test:deployment は既存の検証入口だが、本レビューでは実行していない。Linux native packaging の新経路は当該 fixture の適応と Linux 上での実 build・VPS 互換性検査が別途必要。

## Follow-up

- Rust composite action .github/actions/build-rust-control-plane と必要な参照を読取範囲へ追加し、実際の toolchain、package 形式、動的ライブラリ依存を確認する。
- 選定した Linux executor の OS・architecture・Node/Rust 環境と、各 VPS の許可済み送信元・SSH host key・バイナリ互換性を、適切な別途許可のもとで確認する。実 ingress と deploy は未検証。

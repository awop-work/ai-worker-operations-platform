# review-g2-remote-rust-preflight-helper-boundary 実行Summary

- Task: review-g2-remote-rust-preflight-helper-boundary
- Worker: slot-1
- Attempt: 6fe81c4e-3f0c-4dbc-a2ab-cb158e9a338f
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T10:38:06.170Z

## 実行結果

現状、cold VPS で preflight 前に検証・実行できる Rust helper の供給契約は確認できない。最小の移行案は、既存の SSH 転送と呼出し形式を維持し、application build より前に供給・検証できる Linux amd64 の awop-ops helper を用意して、Control Plane の遠隔 manifest validation だけを移すこと。残る Node 処理と Web 経路はそのまま維持する。

## 変更Path

- なし

## 検証

- 指定された workflow、preflight、Rust helper、要件、Ticket、README の読み取り: ソースを確認。ファイル変更、テスト実行、外部接続、Docker build、VPS 操作は行っていない。

## Findings

- 報告（未検証）: 観測: 両 workflow は通知された repository、SHA、任意の target を解決し、Staging は develop、Production は main の checkout に対して SHA の commit 存在と祖先関係を検証する。その後 Linux Node runtime を準備し、設定・Migration preflight を実行してから Rust application release をビルドする。Production は別途 deploy 有効化 gate を持つ。参照: .github/workflows/deploy-staging.yml、.github/workflows/deploy-production.yml。
- 報告（未検証）: 観測: Control Plane のローカル manifest producer は scripts/awop-ops の control-plane-preflight で、environment、source tree、commit、repository、branch、互換宣言、URL、run ID、attempt を受け取る。tools/awop-ops/src/preflight.rs は schema tree を UTF-16 順に並べた checksum と migration.sql ごとの SHA-256 を算出し、schemaVersion 2 manifest を mode 0600 の create_new で直接書く。既存ファイルを上書きしないが、temporary file の rename による atomic persistence ではない。
- 報告（未検証）: 観測: 両 preflight.sh は manifest と Linux awop-node を SSH/SCP で一時 directory に送り、remote-preflight.sh を stdin に渡す。信頼された SSH 呼出しの引数は directory、source release ID、URL、要求 Node version、Node の SHA-256 であり、manifest 自体の checksum は引数にない。SSH の host key 検証と転送に依存し、遠隔側は Node の非 symlink、checksum、version を確認してから manifest を読む。参照: deployment/staging/preflight.sh、deployment/production/preflight.sh、各 remote-preflight.sh。
- 報告（未検証）: 観測: 遠隔 Node validator は環境、target、repository、branch、commit、run／attempt、source ID、URL、migration compatibility、schema checksum、migration 名・checksum・重複、および Web の空 migration 条件を検査し、5 行の値を出力する。その後 Shell が呼出し側の source ID と URL を照合する。Node はさらに DB URL の解釈と psql 起動、Migration 状態判定、attempt record の JSON 生成にも使われる。記録は mktemp に生成後 sudo install で目的ファイルへ書き、rename による atomic 更新ではない。参照: deployment/staging/remote-preflight.sh、deployment/production/remote-preflight.sh。
- 報告（未検証）: 観測: scripts/awop-ops は runner 上で Cargo を起動し、tools/awop-ops/cargo は Rust 1.99.1 を要求する。これは VPS 用 Linux binary の供給・検証ではない。.github/actions/build-rust-control-plane/action.yml は Linux amd64 の application workspace を preflight 後にビルドする。awop-db は local DB と migration tree を対象とする別の CLI で、manifest validation の入口はなく、cold VPS に既存 release がある保証もない。参照: tools/awop-ops/src/main.rs、tools/awop-ops/cargo、crates/awop-control-plane/src/bin/awop-db.rs。
- 報告（未検証）: 提案: awop-ops に Control Plane の遠隔 manifest 検証入口を追加し、既存 Node validator と同じ受理条件、5 行の標準出力、外側のエラー表示と実行順を保持する。Linux amd64 helper を同一 job 内で application build 前に供給し、既存の SCP と stdin 経由の bash 呼出しを維持して checksum 検証後に実行する。SSH command の引数形式や allowlist を変えずに checksum と helper identity をどう渡し、検証するかが未確定であり、既存の信頼境界を弱めない具体的な契約が必要。GitHub Artifact upload は不要。
- 報告（未検証）: 未解決: 現行ソースは preflight 前の Linux helper のビルドまたは固定済み配布物、その provenance、実行環境互換性、checksum の信頼された受渡しを提供していない。これらを定めない限り Rust 遠隔 validator への切替は実装可能と断定できない。Node は DB query、Migration 比較、記録生成と Web に必要なため、この限定移行だけでは Node runtime の転送は不要にならない。
- 報告（未検証）: 検証候補: 両 workflow の validate job は npm run check:deployment と npm run test:deployment を実行する。deployment/staging/README.md は空 host／前 release、設定不備、Migration 不整合や forward Migration を mock host・DB 応答で検証すると説明し、production README も同じ二つのコマンドを示す。tools/awop-ops の Rust test には UTF-16 順序と両環境の release 設定・通知の検証がある。遠隔 validator の等価性を保証するには、両環境の正常・不正 manifest、出力、失敗順序、Web 回帰を既存 fixture で確認する必要があるが、現時点でその網羅はソース確認できていない。
- 報告（未検証）: 実環境の未確認事項: fixture は実 VPS、SSH allowlist、Linux helper の ABI／実行権限、実 DB の状態、CI runner の Rust toolchain や依存供給を証明しない。専用ローカル PostgreSQL の opt-in migration test は別途存在するが、README は実 Deploy や GitHub Actions の証拠にはならないと明記している。過去の Ticket 記録は現在の snapshot の実行結果として扱えない。

## Follow-up

- なし

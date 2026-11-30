# cp-c10-release-review 実行Summary

- Task: cp-c10-release-review
- Worker: slot-2
- Attempt: 3bee292f-ff11-48b1-b52e-3b98ab39b532
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-26T11:17:05.994Z

## 実行結果

既存の Node 配布経路は Rust バイナリへの単純な差し替えを受け入れず、特に切戻し時に新旧の unit と配布物が食い違う。ローカルで変更・検証できる境界は整理したが、O2 の正式な内容と C10 の正式 Ticket は指定された読取範囲に含まれず、依存関係を確定できない。

## 変更Path

- なし

## 検証

- 指定された配布設定、Workflow、要件、Rust 起動コードおよび CI 設定の読み取り: 完了。実装、テスト、DB 接続、外部接続、サービス操作は行っていない。

## Findings

- 報告（未検証）: 【観測・unit】Staging の unit は [local path omitted] を作業ディレクトリとし、同梱 Node または旧共通 Node で Next.js を起動する。Production の unit も同じ構成である。Rust 配布物だけを置いても起動できず、既存 unit の一方的な差し替えは旧 Node release の起動を壊す。deployment/staging/systemd/awop-control-plane.service:12、18、deployment/production/systemd/awop-control-plane.service:12、18。
- 報告（未検証）: 【観測・作業ディレクトリ】Rust の実行入口は --routes と --local-preview のみで、後者は既定で loopback の 3001 を使い、CREDENTIALS_DIRECTORY と DB credential を要求する。さらに相対パス prisma/migrations を読み、既存 schema と migration history の一致を確認する。したがって Rust 用 unit の ExecStart、credential の供給、release 内の migration tree と WorkingDirectory は一体で設計する必要がある。現状の local-preview を Staging 対応済みと判断する根拠はない。awop-control-plane/crates/awop-control-plane/src/main.rs:37-61、142-160、241-246。
- 報告（未検証）: 【観測・manifest と payload】Staging は Node runtime、application.tar.gz、service.unit、release-manifest.json、SHA256SUMS を前提とする。Workflow は Next.js を build し、Node/npm を同梱し、application と unit の digest を release ID に反映する。preflight は schemaVersion 2、repository、commit、migration checksum と expand-compatible 宣言を検証する。Rust payload を出すには build・packaging・検証を変更する必要があり、unit だけでは成立しない。deployment/staging/README.md:110-128、.github/workflows/deploy-staging.yml:229-247、354-463、deployment/staging/remote-preflight.sh:46-81。
- 報告（未検証）: 【観測・DB 照合】既存 preflight は _prisma_migrations の状態と checksum を manifest の migration 一覧と照合し、deploy は release 内の Prisma validate、migrate status、forward migration と適用後 status を使う。Rust 起動時の既存 schema と migration history の確認はこの deploy gate 全体の代替と証明されていない。deployment/staging/remote-preflight.sh:348-404、deployment/staging/remote-deploy.sh:788、829、878、awop-control-plane/crates/awop-control-plane/src/main.rs:142-160。
- 報告（未検証）: 【観測・切戻し】現行 deploy は新しい service.unit を systemd に install してから symlink を切り替えるが、失敗時の rollback は旧 release の symlink に戻して同じ service を restart し、旧 unit を復元しない。そのため Rust 専用 unit をそのまま導入すると、旧 Node release へ戻しても Rust 用 ExecStart が残る。旧 Prisma による status と成功記録も必要で、schema 互換性が確認できなければ停止を維持する。deployment/staging/remote-deploy.sh:390-465、487-518、841-848、deployment/staging/README.md:100、requirements/10-deployment-and-quality.md:142。
- 報告（未検証）: 【提案・ローカルで可能な最小範囲】既存 Node unit と deploy 経路を維持したまま、Rust release 用 unit と payload の契約を独立して設計し、切戻し時に release に対応する unit も復元する方式、または旧 Node と Rust の双方を確実に起動できる unit を検討する。fixture で Node→Rust の起動失敗、旧 unit と symlink の復元、旧 Prisma status、health、未知の migration 状態で停止継続を検証できる。既存のローカル fixture は遠隔 deploy や実 DB の証拠ではない。deployment/staging/README.md:31、46、100-106。
- 報告（未検証）: 【未確定・O2 境界】指定範囲では O2 と C10 の正式 Ticket を確認できず、何が O2 の成果物・受入条件か断定できない。Rust の production 起動、credential と migration 運用、実 DB 互換性、実 Staging の切替・障害復旧の根拠は別途必要であり、ローカル fixture の成功だけで release readiness としない。要件は既存永続形式の維持と、状態・互換性が不明な場合の停止継続を要求する。requirements/10-deployment-and-quality.md:89-91、142。
- 報告（未検証）: 【観測・Production】Production は将来同じ VPS・配置先・service と配布の仕組みを利用する設計であり、別の配置先を前提に衝突を回避できない。Production workflow は明示的な有効化まで build/deploy を skip する。deployment/production/README.md:26-49。

## Follow-up

- O2 と C10 の正式 Ticket、および必要な関連設計文書の読取範囲を提示し、依存と受入条件を確定する。

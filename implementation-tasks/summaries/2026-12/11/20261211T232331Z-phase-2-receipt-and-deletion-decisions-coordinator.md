# 第2リリースのTask受領順と削除済みProjectの復元防止

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T23:23:31Z

## 実行結果

[前回の照合](./20261211T231855Z-phase-2-premises-review-coordinator.md)を受け、利用者が承認した2点を第15章と検討ドラフトに反映した。[2回目の方針決定](./20261211T151500Z-phase-2-second-review-decisions-coordinator.md)のうち、§8の候補をProjectごとに最大1件とする扱いと、§15の削除台帳廃止に関する判断を今回の合意で更新した。

- [Taskの提案と受領](../../../../requirements/17-second-release.md#次に着手するチケットの提案)では、同じ対象の変更に順番が必要な場合は先着順を守る。独立したTaskは個別に受領条件を判定し、担当区分、優先度、ほかの担当者が待つ後続Taskの有無、待ち行列に入った順で提案する。
- [Projectの復元防止](../../../../requirements/17-second-release.md#削除したprojectの復元防止)では、削除時にS3の台帳を更新する。記録を確認できない場合は削除を保留し、理由を表示する。公開前の試験では、削除後に次のバックアップを取得する前に、削除前の世代を復元する。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`
- このSummary

## 検証

第2章の削除条件、第6章の待機と再開、第7章の先着順、復元手順の台帳照合を確認した。変更箇所の参照先と行末空白を検査し、`git diff --check` も実行した。

## Follow-up

実装時はWebとAI CLIでの提案と受領を同じ条件で確認する。実S3を使うStaging復元試験は公開前に実施する。今回は要件の更新まで。

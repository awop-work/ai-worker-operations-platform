# R2-W03の結合確認

- Worker: `coordinator`
- Attempt: 手動確認 01
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-15T17:05:33Z

## 実行結果

[R2-W03](../../../EXECUTION_ORDER.md#r2-w03)の27件について、変更した処理と試験の到達範囲を各チケットの記録と照合した。実機の検証や実際のサービスへの接続は別に追跡する。

## 変更Path

`implementation-tasks/` の進捗と実行単位、`requirements/` の対応言語と通知の閲覧条件、`basic-design/` と `detailed-design/` の対応箇所。製品の変更は以下のPRに分けた。

## 検証

- [Protocol #31](https://github.com/awop-work/awop-protocol/pull/31) の途中の版 `8087d7c1` に [Web #69](https://github.com/awop-work/awop-web/pull/69) と [Control Plane #203](https://github.com/awop-work/awop-control-plane/pull/203) の作成要求を合わせた。WebでURL指定時に名前とURLを一度だけ送った。サーバーで連携に失敗したときはプロジェクトと解析予約を残さなかった。
- [Runner #83](https://github.com/awop-work/awop-runner/pull/83) は共通契約 `252293591e` を使用。所有者の選んだ両CLIを模擬し、計画、読み取り専用の調査、調査結果に対応する更新案の返却を確認した。[Workflow #6](https://github.com/awop-work/awop-workflow/pull/6) の受領条件と実際の保存結果は後続のサーバー結合時にも照合する。
- [Ops #8](https://github.com/awop-work/awop-ops/pull/8) の入口で、Webのコード発行、Runnerでの交換、登録後の通信を隔離環境で確認した。実際の登録や配布は行っていない。
- サーバーの通知試験がCIの共用DB試験に含まれて失敗した。[試験を分離](./20261215T170030Z-R2-W03-PR203-backup-test-slot-1-attempt-01.md)し、変更前の10件と変更後の共用9件・専用1件を照合した。専用PostgreSQL 16で移行前からのデータ、二重起動時のメール1通、参加者の3役割と脱退・失効後の拒否を再確認した。

## Findings

初期の多言語調査では追加言語に合成した解析結果を使った。その後、[各言語の実装](../../../17-phase-2/tickets/AWOP-17-17.md)でソースを入力し、宣言、参照、未解決の件数と履歴表示を確認した。確認した構文と未対応の構文は各チケットに記載した。

## Follow-up

両CLIの実機での通信、本人認証の発行、調査結果のサーバー保存と受領の再判定、開発管理者本人のRunnerへの配送は未確認。各PRのCIはGitHubで追跡し、マージ・配布は別に判断する。

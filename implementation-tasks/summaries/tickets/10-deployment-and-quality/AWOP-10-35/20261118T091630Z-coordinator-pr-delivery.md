# AWOP-10-35 の PR 提出記録

提出ブランチは各リポジトリの `refactor/awop-10-35-consolidated`、対象は `main`。

| リポジトリ | 提出内容 | PR |
| --- | --- | --- |
| Protocol | 契約の責務、検証結果、CI の依存取得 | [#19](https://github.com/awop-work/awop-protocol/pull/19) |
| Runner | 実行・復旧・Finalizer とテスト収集 | [#56](https://github.com/awop-work/awop-runner/pull/56) |
| Control Plane | 状態判定、再送、DB テストと CI | [#157](https://github.com/awop-work/awop-control-plane/pull/157) |
| Web | 承認入力、画面状態と CI | [#52](https://github.com/awop-work/awop-web/pull/52) |
| 仕様 | Ticket、受け入れ記録、ローカル・デプロイツールの整理 | 本記録を含む PR |

Protocol の提出コミットを 3 Consumer が固定参照する。Control Plane のプロセス検証も Runner の提出コミットを固定参照する。Protocol の CI 専用 worktree を照合し、重複した型検査の削除を提出内容に含めた。Runner の Git fixture と Control Plane の返信復旧の worktree 差分は、現在の実装に反映済みであることを確認した。

製品・テストの入力は[受け入れ時の検証](20261118T080535Z-coordinator-acceptance.md)に対応する。提出用 Protocol のテスト 262 件、パッケージ内容、Control Plane の型検査、Web の型検査とルートテスト 140 件を再確認した。仕様ではローカルツール 24 件とデプロイ検証 130 件、Staging／Production の設定検査が成功した。

テストの一時リポジトリ、ビルド出力、配布イメージと作業中のデプロイ方式変更は提出対象から除いた。GitHub Actions での時間比較とリリースは親 Ticket で追跡する。

## 作業記録

退避していた記録から、リファクタリングの実装、レビュー、検証に対応する作業記録を累計3,325件追記した。記録には、Repositoryの基準ブランチ確認（AWOP-02-09）、Claim再送（AWOP-06-03）、Remote Cancel（AWOP-07-12-R6）、Generic Analyzer（AWOP-08-02）の作業を含む。各記録の日付は、その記録が確認した時点を表す。現行の実装と受け入れ結果は[受け入れ記録](20261118T080535Z-coordinator-acceptance.md)にまとめている。

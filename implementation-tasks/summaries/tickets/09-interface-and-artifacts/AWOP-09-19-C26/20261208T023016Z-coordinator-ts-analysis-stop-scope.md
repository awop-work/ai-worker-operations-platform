# AWOP-09-19-C26 旧TSの初期解析での停止と再送

- Worker: Coordinator
- Attempt: 手動記録／旧TS版を基準に試験範囲を決定
- Outcome: `completed`
- Execution Repository: `runner`、`spec`
- Updated At: 2026-12-08T02:30:16Z

## 実行結果

利用者の判断基準に従い、旧TS Runner `84ab9b8` の実装と試験からG1に残す範囲を確定した。旧版の初期解析には、設定済みのCodexで意味提案を実行し、保存済みの解析結果を再接続後に再送する経路があった。稼働中のCodexを接続断に連動して停止し、停止確認後の結果を新セッションへ通知するStaging試験は、第2フェーズで扱う。G1では旧版にあったセッションの照合、同じ解析を繰り返さないこと、保存済み結果の再送を確認する。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- Rust移植計画書のG1の受入範囲とStaging受入状況

## 検証

- Runner `84ab9b8` の `src/runtime/remote-cancel-production-host.ts:1250` と `src/runtime/initial-analysis-production-loop.ts:51` で、通常Runnerが現在のセッションで命令を受領し、設定済みSupervisorで処理する配線を確認した。
- `src/initial-analysis/semantic-supervisor.ts:21–41,119–123` は切断から独立したCodexプロセスを起動し、90秒のタイムアウトでそのプロセスグループへの停止を試みる。停止確認を待たず失敗を返す。`src/initial-analysis/runner.ts:795–804` は提案の完了を待ってセッションを照合する。ポーリングの停止信号は追加の受領を止める経路にある。
- `tests/unit/initial-analysis/runner.test.ts:379–414,628–668` は、合成Analyzerでの完了済み結果の再送と途中でのセッション変更を検証する。`tests/integration/awop-04-13-initial-impact-supervisor.test.ts:12–19` は、試験用プロセスで提案の受取を検証する。
- Runner 0.2.7取り込み後のCIで、初期解析の確認済み停止結果の再送、応答を失った場合の再送、停止未確認時の保留が成功した。[RunnerのCI](https://github.com/awop-work/awop-runner/actions/runs/47966001739)
- 意味提案の正常系は、既存の隔離試験で実Codexと合成モデルを使い、Rust Control PlaneのHTTP APIを経由して下書きに提案1件が残った。Codexの起動と停止を扱う `process_io.rs` のblobは0.2.7の取り込み後も同一だった。[意味提案の隔離試験](20261207T075442Z-coordinator-supervised-analysis-http-and-release-inputs.md)
- Stagingの `awop-demo` では0.2.7による静的下書きの保存とWeb表示が成功した。 [Stagingの下書き](./20261208T022245Z-coordinator-staging-draft-web-acceptance.md)

## Findings

Specialistの旧版ソース照合を、Coordinatorが固定コミットと利用者の判断基準で検証した。レビュー報告は、G1の範囲の照合が未完了だったため `changes_requested` とした。移植の受入範囲はCoordinatorが上記のとおりに確定した。[旧版の読み取り専用レビュー](../../../2026-12/08/20261208T022958Z-review-g1-ts-analysis-stop-compatibility-slot-1-attempt-01.md)

## Follow-up

第2フェーズで実行中のCodexを使う停止・再接続のStaging検証を扱う。失敗後の初期解析の再実行ボタンも第2フェーズ。G1の他の受入項目とG2のCI・撤去は、それぞれの証拠で判断する。

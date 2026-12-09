# AWOP-10-08-C0 移植前と現行のControl Plane CI実績

- Task: AWOP-10-08-C0
- Worker: Coordinator
- Attempt: GitHubの実行記録を試行単位で照合
- Outcome: partial
- Execution Repository: control-plane、spec
- Updated At: 2026-12-08T07:56:45Z

## 実行結果

| PR | 成功した試行の全体時間 | 実行したジョブの合計 | 検査の内訳 |
| --- | ---: | ---: | --- |
| #160 | 11分44秒 | 11分37秒 | TypeScriptの通常検査 5分10秒、Critical database gates 6分27秒 |
| #182 | 19分15秒 | 19分05秒 | Rust契約 14分44秒、結果確認 9秒、Critical database gates 4分12秒 |

どちらも初回の成功試行。全体時間はGitHubが記録した試行開始から完了更新まで。旧DBゲートは両方で同じRunner IDを使用し、他のジョブはRunnerの割当が異なる。Rust契約ジョブには固定Runnerのビルド、合成初期解析、Rustの専用DB試験が含まれる。初期キャッシュ状態と同時負荷は記録で確認できなかった。差の7分31秒を言語間の速度差には使わない。 [移植前のCI](https://github.com/awop-work/awop-control-plane/actions/runs/44929772555) · [現行のCI](https://github.com/awop-work/awop-control-plane/actions/runs/48010082507)

移植途中のPR #171は2回目で成功していた。成功試行に見えるRustジョブのID・開始時刻・終了時刻は初回と同じで、Rustを再実行していない。1回の新旧全体実行の比較からは除外した。 [#171のCI](https://github.com/awop-work/awop-control-plane/actions/runs/46038243430)

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- GitHubの実行メタデータと試行別のジョブ一覧で、開始・終了・成功・Runner IDを照合した。必須ジョブのみを合算し、手動起動時のみ実行されるスキップ済みジョブは除外した。
- `26d9455` と `4bf524c` のCI定義、DB準備と依存のアクション、結果継続試験のソースを比較した。旧結果継続試験と依存取得手順は同じだが、DB準備と移行SQLに差がある。

## Follow-up

- 同条件の比較には、既存の共通DB検査とビルドの計測を使う。今回の記録では、全工程の実行機割当、初期キャッシュ、検査範囲を揃えた比較は確定していない。

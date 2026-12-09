# g1-measured-ci-and-queue-evidence-review 実行Summary

- Task: g1-measured-ci-and-queue-evidence-review
- Worker: slot-1
- Attempt: 3ed92c22-6b41-43d5-88e3-039bede5c763
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-06T16:22:15.890Z

## 実行結果

保存済み記録には旧版とRust版のQueue待ち実測があるが、条件が異なるため性能比較には使えない。CIログも対象、実行機、キャッシュ条件が揃っておらず、旧版とRust版のCI所要時間の比較には使えない。同一条件で両版を測る既存入口は、指定された読取範囲からは確認できなかった。

## 変更Path

- なし

## 検証

- 指定された文書、CI設定、試験コード、保存済み3ログの読み取り: 実行済み作業の再実行、外部接続、ファイル変更は行っていない。指定ログのうち control-plane-job-145892521156.log は空だった。

## Findings

- 報告（未検証）: 観測事実: docs/migrations/rust/compatibility-matrix.md:82 には、PostgreSQL 16の独立DBを使ったローカル混在試験があり、Queue待ちをDBの eligible_at から claimed_at と定義している。CP／Runnerの順でTypeScript／TypeScriptは5,174 ms、TypeScript／Rustは557 ms、Rust／TypeScriptは152 ms、Rust／Rustは679 ms。各構成1回で起動・ウォームアップ条件が異なり、版間比較はできない。記録にはこの試験の各CP・Runnerの正確なソースSHAが明記されていない。
- 報告（未検証）: 観測事実: implementation-tasks/summaries/2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md は、同一VPSでRust CP f72d5ef1と旧TypeScript CP c19e46dfをRust→旧版→Rustの順に実行した記録。隔離DBとループバック接続でヘルスAPIを10回ウォームアップ後に60回直列測定し、中央値は0.276／1.762／0.262 ms、p95は0.383／3.156／0.535 ms。これはヘルスAPI等の測定であり、タスク処理とQueue待ちは含まれない。
- 報告（未検証）: 観測事実: 保存済みCPのRust contractsログは2026-12-06 02:34:04〜02:48:53 UTCの約14分49秒、Runner validateログは00:58:05〜01:56:18 UTCの約58分13秒のログ記録範囲。前者はself-hosted macOS上でRustのformat、clippy、test、release build、DB契約試験を含む。後者は別のself-hosted Macでnpm依存導入、Rust試験・ビルド、TypeScriptのunit・integrationを含み、integrationは失敗した。ログ先頭と末尾の差はジョブ全体の正式な所要時間やCI待機時間を保証しない。
- 報告（未検証）: 判定: 上記ログは異なる製品・Job・試験範囲で、Runner側にはNodeのツールキャッシュとnpmキャッシュ設定が確認できる。CP側のCargoキャッシュの初期状態や両ジョブのキャッシュ同等性は確認できず、時刻差を言語間のCI速度比較に使えない。現行の control-plane/.github/workflows/ci.yml:29 にもRust contractsと複数の別DBゲートがあり、単一の同等な旧・新測定ではない。互換行列のWeb・Protocol・中央配布検査のCI時間も構成と実行機が異なると明記されている。
- 報告（未検証）: 観測事実: control-plane/tests/load/database-fair-dispatch-measurement.test.ts:351 は認証付きQueue claimやSafety Queueを扱う既存の専用DB試験。Safety操作の受付からdispatchまでを performance.now() とサンプル時刻で計測する。一方、control-plane/tests/load/database-fair-dispatch-fixture.ts:547 はTaskの eligibleAt と enqueuedAt を固定の measurementAt に設定するため、その値を実際の経過時間の起点として扱えない。Safety待ちとTaskの eligible_at→claimed_at は別指標である。
- 報告（未検証）: 提案: 新規のTask Queue比較では、混在試験と同じ定義で実際のDBの eligible_at と claimed_at を取得し、同一ホスト、DB、負荷、起動・ウォームアップ条件、CP／Runner構成を揃えて複数回測る。既存のfair-dispatch試験は専用DB・claim経路の調査入口になるが、現状の固定時刻fixtureをそのまま同等比較の入口と断定できない。

## Follow-up

- 同一条件のCI比較経路と混在試験の正確なソース版を確定するには、対象実行のworkflow定義、各Jobの開始・終了情報、ソースSHA、キャッシュ初期状態、および混在試験の実行入口を含む追加証拠が必要。

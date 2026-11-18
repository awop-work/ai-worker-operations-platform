# control-initial-delegation-claim-race-v3-review-20261104 実行Summary

- Task: control-initial-delegation-claim-race-v3-review-20261104
- Worker: slot-1
- Attempt: d010c75a-a241-4c93-ab2f-17b0547c5396
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T10:41:01.184Z

## 実行結果

対象の claim race は、再送 claim による version 更新と初回 SAFE_STOP の条件付き失効によって抑止され、同一 ID の再配送も維持されています。ただし、IN_FLIGHT の本番回復経路は確認できず、追加された DB 競合テストも未実行です。実 DB・socket・Runner の検証は保留です。

## 変更Path

- なし

## 検証

- 読み取り専用のソース、対象テスト、要件、git diff／git show の確認: 実施。契約上の制約に従い、テスト、DB、socket、Runner、外部接続は実行していない。

## Findings

- 報告（未検証）: 【回復上の懸念】UNKNOWN、completion 記録失敗、または失効失敗後は IN_FLIGHT が残る。src/control-server/analysis/initial-analysis.ts:859-902 は同一 ID の再送を可能にする一方、src/auth/server-runtime-owner.ts:686-692 から起動される自動処理は src/control-server/analysis/automatic-initial-analysis.ts:99-106 で IN_FLIGHT を検出すると要求を消費し、再調停しない。本番 pull transport の src/control-server/runner/initial-analysis-production-transport.ts:132-145 は ACCEPTED のみを取得し、進捗受付も src/control-server/runner/initial-analysis-progress.ts:103-106 で ACCEPTED を要求する。別の結果 ingress が到着すれば completion できる経路は src/control-server/runner/initial-analysis-runner-transport.ts:683-749 にあるが、結果の到着自体を起動する保証は確認できない。自動処理が IN_FLIGHT を再送しない制限は HEAD にも存在する。一方、この変更は stale SAFE_STOP や条件付き失効の失敗でも IN_FLIGHT を保持し得るため、回復を要する場合が増える。要件 requirements/09-interface-and-artifacts.md:87 の不確定結果による自動再実行防止を保ちつつ、同一 ID の照合・回復主体を明確にする必要がある。
- 報告（未検証）: 【競合修正の観察】src/control-server/persistence/analysis-binding-repository-snapshot.ts:241-261 は初回と IN_FLIGHT 再送の双方を状態・version 条件で更新し version を進める。src/control-server/persistence/analysis-binding-repository-store.ts:357-370 の失効は ACTIVE・IN_FLIGHT・初回 version の一致を要求する。先に再送 claim が確定すれば旧 SAFE_STOP は失効できず、失効が先なら再送 claim は拒否される。ACCEPTED completion は同 snapshot:264-306 で冪等に扱われる。Runner の同一 Binding の並行受領・再起動後の重複抑止を表す fixture は runner の tests/unit/initial-analysis/runner.test.ts:278-323 にあり、C26 と C33-D3 の同一 ID 再送要件に沿う。
- 報告（未検証）: 【不正 return】src/control-server/analysis/initial-analysis.ts:836-858 は null、undefined、不正 kind、getter、例外を投げる Proxy、負数・小数・安全整数範囲外の version を配送前に拒否する。tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:202-221 はこれらの代表例と配送ゼロを検査する。指定範囲内で claim return を分岐に使う実装 consumer は delegateOnce と repository wrapper であり、直接呼び出す fixture のうち結果を比較する箇所は新しい object 形式に対応している。明示的な未知 kind と throwing descriptor trap の個別ケースは追加すると境界の意図が明確になる。
- 報告（未検証）: 【テスト範囲】tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:224-304 は先行 ACCEPTED 後の再送 SAFE_STOP、および再送開始後の初回 SAFE_STOP を completion 前後で表す。tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:495-559 は両勝者の transaction を設け、P2034 の変換または stale update を許容する。ただし opponentStarted は相手 query の実行前に通知されるため、実際に DB 上で待機・競合したことや P2034 発生を保証しない。claim 側の P2034 再試行も発生を断定できない。tests/integration/automatic-initial-analysis.test.ts:135-140,178-183 の進捗検査は再送 claim と completion の後に逐次実行され、進捗更新との同時競合・再試行は検証しない。
- 報告（未検証）: 【失敗報告と外部挙動】検証済み Runner SAFE_STOPPED の ingress は src/control-server/runner/initial-analysis-runner-transport.ts:727-740 から通常の invalidate を呼び、src/control-server/persistence/analysis-binding-repository-store.ts:462-515 で失敗報告を記録して ACTIVE Binding を失効する。この経路は claim version による条件付き失効とは別で、HEAD にも存在する。今回の変更では、初回配送の SAFE_STOP が再送 claim 後に到着すると、その呼び出しは DENIED を返すが Binding は安全側に ACTIVE／IN_FLIGHT のまま残り得る。

## Follow-up

- 本番で IN_FLIGHT の同一 ID を照合・回復する主体と、権限・期限・結果不明時の扱いを確認する。必要な同一 ID 再送を削除しない。
- 専用 Test DB で追加 fixture を実行し、相手 transaction が実際に競合点に到達したこと、P2034 の処理、進捗更新との競合を検証する。実 socket と Runner を含む検証は別途行う。

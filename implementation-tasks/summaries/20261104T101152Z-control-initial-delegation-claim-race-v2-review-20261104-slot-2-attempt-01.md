# control-initial-delegation-claim-race-v2-review-20261104 実行Summary

- Task: control-initial-delegation-claim-race-v2-review-20261104
- Worker: slot-2
- Attempt: 1cae8c7f-2346-4d7c-a8e9-a2216dfe9e39
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T10:11:52.544Z

## 実行結果

読み取り専用レビューで、claim 値の検証漏れと必要な競合テストの不足を確認した。修正は同一 ID の再配送を維持し、先行 claim の失効が再送 claim を取り消す競合を version で防いでいる。対象差分には広範な既存変更が混在しており、全経路の独立レビューは完了していない。

## 変更Path

- なし

## 検証

- git diff -w -- 対象の初期解析・永続化・テストファイル: 実差分を読み取り専用で確認。広範な既存差分が混在しているため、報告された変更箇所を中心に照合した。
- テスト・DB・Runner・socket の実行: 契約に従い未実行。追加 DB テストの実行結果と Serializable 競合時の実挙動は未検証。

## Findings

- 報告（未検証）: 【不具合】src/control-server/analysis/initial-analysis.ts:848 は claimDelegation の戻り値が null または undefined の場合、claim.kind 参照で TypeError を投げる。この参照は claim 呼び出しの catch の外にあり、start の DENIED に変換されない。旧文字列 "CLAIMED" は拒否されるが、kind が CLAIMED の不正なオブジェクトは version の検証なしに送信へ進む。外部 port の戻り値を検証し、不正値は送信せず拒否するテストが必要。
- 報告（未検証）: 【テスト不足】tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:202 は先行送信が SAFE_STOP、再送が ACCEPTED の二つの完了順序を検証している。先行送信の ACCEPTED 完了後に、既に claim 済みの再送が SAFE_STOP を返す逆のケースはない。ACCEPTED が維持され、失効が呼ばれないことを明示的に検証する必要がある。
- 報告（未検証）: 【テスト不足】tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts:307 は二つの claim を並行実行し、両方が完了した後に古い version の失効が ACTIVE を維持することを確認する。失効 transaction と再送 claim transaction が実際に競合する二順序、すなわち再送 claim が先に commit して旧失効が無効になる場合と、失効が先に commit して再送 claim が送信可能な結果を返さない場合は検証していない。P2034 の再試行と最終状態も各順序で確認する必要がある。
- 報告（未検証）: 【確認済みの挙動】src/control-server/persistence/analysis-binding-repository-snapshot.ts:241 では PENDING と IN_FLIGHT の双方を同じ行の state・version で条件付き更新し version を増やす。初回だけ version 付き CLAIMED を返し、再送には IN_FLIGHT を返す。src/control-server/analysis/initial-analysis.ts:856 では初回 claim の SAFE_STOP のみ条件付き失効し、再送の SAFE_STOP は失効しない。ACCEPTED 完了は状態を確認して冪等に処理され、UNKNOWN は IN_FLIGHT を維持する。同一 ID の再送は C26 の冪等受領要件に沿う。
- 報告（未検証）: 【回復上の未解決事項】再送 claim 後の SAFE_STOP は IN_FLIGHT を残す。src/control-server/analysis/automatic-initial-analysis.ts:99 は次回処理時に IN_FLIGHT を検出して予約を消費し、自動再送しない。これは requirements/09-interface-and-artifacts.md:87 の不確定結果による自動再実行防止と整合する。src/control-server/analysis/initial-analysis.ts:988 と persistence/analysis-binding-repository-store.ts:224 には認可・snapshot 条件を満たす同一 binding の再利用経路があるが、この状態を本番で再調停する主体が存在することまでは確認できていない。再送 SAFE_STOP により必ず回復不能になるとは断定できない。
- 報告（未検証）: 【競合と失効】claim と completion は Serializable の P2034 を最大3回試行する一方、条件付き失効は再試行せず、呼び出し側は失効エラーを吸収する。競合や DB 障害後には安全側の IN_FLIGHT が残り得る。これは外部効果が不確定な場合の安全性を保つが、回復主体の確認と競合テストが必要。src/control-server/runner/initial-analysis-progress.ts:103 は ACCEPTED の進捗だけを version 条件で更新し、P2034 を再試行するため、進捗更新を IN_FLIGHT 中の通常の競合原因とは扱えない。
- 報告（未検証）: 【既存境界】旧 persisted binding の repositoryRunnerBindingId が null の場合、src/control-server/persistence/analysis-binding-repository-mapping.ts:146 で拒否され、issue や claim の呼び出し側で失敗として扱われる。認証済み Runner の SAFE_STOPPED 結果は src/control-server/runner/initial-analysis-runner-transport.ts:727 から別の invalidate 経路へ渡され、同 repository-store.ts:462 で相関と generation を検査して失効・失敗進捗を記録する。初回 claim の version 条件付き失効とは別経路として維持されている。

## Follow-up

- claim の null、undefined、不正な kind・version、旧文字列を拒否し、例外や送信を起こさないことを検証する。
- 先行 ACCEPTED 完了後の再送 SAFE_STOP、および claim と失効の両 transaction 順序を追加し、専用 DB で競合と P2034 を検証する。
- IN_FLIGHT の再調停主体と運用上の回復経路を確認し、残る混在差分と全 claim-return consumer を独立レビューする。

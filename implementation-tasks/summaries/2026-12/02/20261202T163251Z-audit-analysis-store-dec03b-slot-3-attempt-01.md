# audit-analysis-store-dec03b 実行Summary

- Task: audit-analysis-store-dec03b
- Worker: slot-3
- Attempt: e7cf023e-5aa0-4a98-8b35-56469a4194ef
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T16:32:51.293Z

## 実行結果

固定版の保存・再利用経路を照合した。ACTIVE の主要な snapshot 比較と保存値は両版のコードで確認できた。一方、CLAIMED の再利用条件には差があり、旧公開操作の全利用者と旧試験の個別移植結果を確定する根拠は不足している。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の指定範囲、および parity 資料の読み取り: 実施。テストは実行していない。git は一時キャッシュを作成できない警告を出したが、参照したファイルの取得は成功した。

## Findings

- 報告（未検証）: 観察: 旧 issue は ACTIVE 再利用時に repository、repository-runner binding、task、runner、analyst と、commit・Map version・Map root version・source digest を現在の snapshot と照合する。新規作成時にもこれらの snapshot 値を保存する。根拠: 26d9455:src/control-server/persistence/analysis-binding-repository-store.ts:52,82,193,232,300、analysis-binding-repository-snapshot.ts:466,644。
- 報告（未検証）: 観察: Rust の Browser 開始経路は taskless の同一主体を検索し、ACTIVE の commit・Map version・root version・digest を比較し、不一致を conflict にする。新規行にも同じ4値を保存する。根拠: 81a55d6:crates/awop-control-plane/src/browser_baseline_analysis_start.rs:99,131,137,181。旧試験の stale commit で失敗・更新なし、同値で同 ID・更新なしという期待は 26d9455:tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:97 にある。Rust の同入力による個別実測は確認できていない。
- 報告（未検証）: 観察: CLAIMED 再利用にはコード上の差がある。旧 issue は主体を確認し、保存済み snapshot を現在値と比較せず返すが、Rust Browser 経路は CLAIMED も現在の4値と比較してから resumable draft を探す。Repository が Draft 作成後に進んだ場合の応答差が懸念される。根拠: 26d9455:src/control-server/persistence/analysis-binding-repository-store.ts:224、81a55d6:crates/awop-control-plane/src/browser_baseline_analysis_start.rs:131。実行時の到達条件と製品要件への適合は未確認。
- 報告（未検証）: 観察: 旧 issue は Serializable transaction で正規 Prisma P2002/P2034 を最大3回試し、偽装コードや clock・ID factory の例外を再試行しない。旧試験は試行回数とエラー種別を明示する。Rust Browser は行ロックと一意制約を使い、insert 競合を conflict とする。これだけでは同時発行時の旧応答・再試行との同等性は立証できない。根拠: 26d9455:src/control-server/persistence/analysis-binding-repository-store.ts:139,193,334、tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:52、81a55d6:crates/awop-control-plane/src/browser_baseline_analysis_start.rs:99,181。
- 報告（未検証）: 観察: 自動解析の Rust 経路は taskless の初回 snapshot を保存し、既存 ACTIVE では root、commit、null Map version と delegation 状態を条件に更新する。Runner claim は保存済み snapshot を読みコマンドに渡す。自動解析の DB 試験は同時処理の成功数、binding ID、grant、期限を検査し、parity/native-test-registration.tsv:36 はこの ignored 試験を成功と記録する。ただし旧 store-guard の各期待値を同一入力で比較した結果ではない。根拠: 81a55d6:crates/awop-control-plane/src/automatic_analysis.rs:202,241,292,415、runner_initial_analysis_claim.rs:144,176。
- 報告（未検証）: 観察: 旧公開操作には issue、claimDelegation、invalidateDelegationClaim、completeDelegation、markDelegationUnknown、readResumable、invalidate、read と、Draft 用 snapshot 読取・claim がある。入力検証と保存行 mapping は別関数に分かれ、状態・期限・baseline の整合性を検査する。根拠: 26d9455:src/control-server/persistence/analysis-binding-repository-store.ts:151,342,357,373,389,419,462,525、analysis-binding-repository-snapshot.ts:213,264,309,443、analysis-binding-repository-input.ts:143、analysis-binding-repository-mapping.ts:136。
- 報告（未検証）: 未解決: issue 以外の各公開操作、特に delegation の claim・完了・unknown・条件付き失効、readResumable、failed report の主体と restore generation 検査、Draft claim、汎用 read、入力・mapping の異常行拒否について、指定 Rust 範囲だけでは製品利用者と対応実装・同一入力の結果を網羅できない。parity/case-oracles.tsv:1882–1895 は旧ケースを個別照合対象として記載しており、それ自体を移植成功の証拠とは扱えない。

## Follow-up

- CLAIMED binding の live snapshot 変更後の再利用について、正式要件と Browser 経路の到達条件を確認し、旧・Rust の応答と保存状態を同一条件で比較する。
- 指定範囲外の製品 composition、Draft・progress・delegation 実装と対応 DB 試験を調査対象に追加し、未確認の公開操作と利用者を個別に照合する。
- ACTIVE の4項目それぞれの不一致、保存値、同時発行、失効・再発行を専用 PostgreSQL で比較し、既存の旧試験期待値との対応を記録する。

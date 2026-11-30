# test-audit-control-plane-batch-058 実行Summary

- Task: test-audit-control-plane-batch-058
- Worker: slot-2
- Attempt: 7ba54868-9aa5-4397-aaa0-eced7fb58d91
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:48:52.997Z

## 実行結果

静的調査で16宣言・通常登録16ケースを確認。主分類は全16件D：通常CIのクリーンビルド対象にこのファイルが含まれず、実行入口にも現れない。一方、実行されないこととテストの検出価値は別であり、認証・失効・復旧に有用なケースを含む。テスト実行やファイル変更は行っていない。基準コミットより後の変更を示す証拠は確認していないが、HEADそのものは検証していない。

## 変更Path

- なし

## 検証

- 静的読取: CI workflow、package.json、各tsconfig、compiled-test runner、対象テスト、関連要件: 実施。CI到達性と16宣言の内容を確認。実行テスト、ビルド、HEAD確認は未実施。

## Findings

- 報告（未検証）: CI根拠: .github/workflows/ci.yml:33 は npm run check を実行し、package.json:22-23,43-45,51-53 は3つのrepository buildとコンパイル済みテストを使う。tsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38 のincludeに対象ファイルはなく、ファイル名参照検索でも他テストからのimportは見つからない。scripts/quality/run-compiled-tests.ts:44-61,80-86,119-125 はdist内の生成済み.test.jsを探索する。したがって新規checkoutの通常CIでは未生成・未実行。古いdistが残るローカル実行は別。docs/validation/security-recovery-local.md:10-16 は過去の直接ソース実行を記録しているが、現行CI実行の証明ではない。
- 報告（未検証）: 宣言数16、登録ケース16、動的登録0。以下のforは登録後の1ケース内の反復であり、Node testの個別ケース数には加算しない。主分類D=16、A/B/C/E/F/U=0。Dと価値評価は重複可能。比較対象を網羅していないため、以下の価値は削除可否や一意性を確定するものではない。
- 報告（未検証）: tests/unit/application-session.test.ts:395 D — issue: 既定idle 60分・absolute 24時間、平文非保存と認証成功。認証情報保護に価値あり。
- 報告（未検証）: tests/unit/application-session.test.ts:416 D — authenticateはidleを更新せず、明示操作はidleを延長しabsoluteを維持。セッション契約に価値あり。
- 報告（未検証）: tests/unit/application-session.test.ts:435 D — rotateで新旧materialが異なり旧認証拒否・新認証成功、absoluteとversionを検査。メモリfakeでありDB原子性の証明ではない。
- 報告（未検証）: tests/unit/application-session.test.ts:452 D — idle期限到達でEXPIRED、logoutの再実行falseと再認証拒否、復元世代変更後の拒否・REVOKEDを検査。requirements/13-decisions.md:34 の復元前Session失効に関連。
- 報告（未検証）: tests/unit/application-session.test.ts:477 D — 同一materialでpurposeとenvironmentを変えたHMACの不一致。テストresolverはnamespaceごとに異なる鍵を生成するため、同一鍵でのドメイン分離は証明しない。
- 報告（未検証）: tests/unit/application-session.test.ts:505 D — OAuth Stateのclock、TTL定数、PENDING、平文非保存、期限1ms前の成功と期限到達時のEXPIREDを検査。5分という数値は定数との比較だけでは独立に保証しない。
- 報告（未検証）: tests/unit/application-session.test.ts:550 D — provider、callback、transaction不一致はREVOKED、改ざんはPENDING、restore不一致と期限到達はEXPIRED、期限とbinding同時不一致もEXPIREDを検査。
- 報告（未検証）: tests/unit/application-session.test.ts:631 D — 1ケース内で absent、namespace mismatch、digest mismatch、non-PENDING の4条件を反復し、null、更新禁止、元レコード不変と読み順を検査。拒否は安全性に関係し、読み順は実装詳細への結合を含む。
- 報告（未検証）: tests/unit/application-session.test.ts:668 D — Promise.allの2回consumeで成功1件、CONSUMED、再使用拒否。fakeの条件付き更新での検査でありPostgreSQLの実競合・原子性を証明しない（同ファイル:179-183）。
- 報告（未検証）: tests/unit/application-session.test.ts:692 D — 45分後の操作で元idle期限を越えて有効となり、その後新期限で拒否。利用継続フローに価値あり。
- 報告（未検証）: tests/unit/application-session.test.ts:705 D — 50分ごとの操作28回でidleがabsoluteを超えず、さらに40分後の24時間境界で拒否。内部反復28回は個別登録ではない。
- 報告（未検証）: tests/unit/application-session.test.ts:720 D — 1ケース内でrestore generationがnull、generation文字列invalidの2条件を検査し、store unavailableを返す。復旧・fail-closedに価値あり。
- 報告（未検証）: tests/unit/application-session.test.ts:734 D — 1ケース内で鍵不在undefined、空Uint8Array、resolver例外、空オブジェクトの4条件を反復し、digest不成立・例外、version正規化、resolver thisを検査。別途不正environmentの設定エラーも検査。thisと順序に実装結合を含む。
- 報告（未検証）: tests/unit/application-session.test.ts:749 D — 1ケース内で新鍵のundefined、空Uint8Array、resolver例外の3条件を反復し、SessionとOAuthが旧鍵にfallbackして認証・consumeし、再consumeを拒否。試行順[2,1]も検査。鍵切替時の復旧に価値あり。
- 報告（未検証）: tests/unit/application-session.test.ts:784 D — 不正型の現行鍵でSession/OAuthの検索が設定エラーとなり旧鍵へ進まないこと、直接digestも例外となることを検査。attempted [2]には順序の実装結合もある。
- 報告（未検証）: tests/unit/application-session.test.ts:811 D — lookup例外1種類を1ケース内で反復し、Session/OAuthとも同一例外を伝播し旧鍵へfallbackせず、OAuth transactionを開始しないことを検査。
- 報告（未検証）: B/E/Fとする根拠になる同一境界・入力・結果・障害を満たす代替テストや、互換性・動的参照を含む廃止の証拠は確認していない。D判定はテスト内容の無価値や削除を意味しない。通常CIへの組込み検討前に重複と必要なDB境界保証を別途照合することを提案する。

## Follow-up

- なし

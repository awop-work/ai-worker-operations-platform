# test-audit-web-batch-010 実行Summary

- Task: test-audit-web-batch-010
- Worker: slot-3
- Attempt: 4eebdfca-e242-4d05-addf-c50718e6f189
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:56:45.876Z

## 実行結果

静的監査: 2ファイルに計14件のtest宣言と14件の実行時登録ケース。A=5、B=0、C=1、D=0、E=0、F=0、U=8。ループはテスト内のアサーションを展開するだけで、追加ケースを登録しない。実行状況とテストの価値は別軸であり、分類はCI実行の証明ではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連fixture・要件・テスト参照: 完了。テスト・ビルド・外部接続は契約に従い未実行。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17 の npm run check は tsconfig.test.json で tests/**/*.ts をコンパイルするが、node --test の対象は dist-test/tests/*.test.js の直下のみ。対象2ファイルはその直接対象外。一方 .github/workflows/ci.yml:59-71 は check 成功後に dist-test/tests の深さ2以上の *.test.js を find で収集して実行する。tsconfig.test-render.json:10 は追加のTSXテストを対象とし、以前の出力を消す指定はない。したがって前段が成功し成果物が存在すれば対象2ファイルは後段の収集対象で、静的根拠だけではDにできない。実際のCI実行結果や成功は未確認。
- 報告（未検証）: 登録数: tests/manual-integration-confirmation/interaction.integration.test.ts は5宣言・5ケース、tests/preview/fixtures.test.ts は9宣言・9ケース。test宣言を囲む登録ループ・データ駆動登録はない。fixtures.test.ts:20-28 の検査ループは roles PROJECT_ADMIN/MEMBER/VIEWER × scenarios dashboard/approvals/empty/failure/saved-map の15組、:100-117 と :144-170 は各3 roleを1ケース内で検査する。値は tests/preview/fixtures.ts:27-31。
- 報告（未検証）: A — tests/manual-integration-confirmation/interaction.integration.test.ts:93 「a failed Task reread retains the existing pre-submission message」: GET 503をAPI client経由で返し、送信失敗文言と書込み0件を同時に確認。再取得失敗時に誤書込みしない重要な失敗フロー。
- 報告（未検証）: A — tests/manual-integration-confirmation/interaction.integration.test.ts:113 「manual Integration Confirmation sends only the entered target and can be cancelled for re-entry」: COMMIT送信の全ターゲット属性、取消しによる入力消去、PR切替後の番号42とnull属性を検査。手動対象指定と再入力の重要フロー。仕様根拠 requirements/04-workflow.md:226-228。
- 報告（未検証）: A — tests/manual-integration-confirmation/interaction.integration.test.ts:159 「manual Integration Confirmation shows validation and server failure without claiming completion」: 空入力で通信0件・エラー、入力後のCONFLICTで1件・照合失敗表示・成功文言なしを検査。手動指定だけで完了としない失敗フロー。requirements/12-acceptance-scenarios.md:179。
- 報告（未検証）: A — tests/manual-integration-confirmation/interaction.integration.test.ts:187 「manual Integration Confirmation hides operations for non-assignees and non-confirmation tasks」: canConfirm=falseで入力・照合開始ボタンなし、対象外タスクでpanelがnull。ユーザーに見える操作境界であり、サーバ認可を検証するものではない。
- 報告（未検証）: A — tests/manual-integration-confirmation/interaction.integration.test.ts:202 「manual Integration Confirmation shows confirmed verification without a completion claim」: 確認済みラベル、SHA・digest表示、不要な詳細文言・待機/成功/完了文言の不在、入力欄なしを検査。照合とTask完了を混同しない表示境界。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:17 「preview catalog covers role and state switches for the real project screens」: 15 role/scenario組の識別子、dashboardの7状態、未割当・競合・依存・map・成果物/evidence・PR・comments・finalizerを一括確認。プレビューのデータ網羅性は確認できるが、製品契約としての必要性や同一故障を検出する代替は未確定。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:53 「preview catalog covers the empty Project boundary, private Request detail, and saved Maps」: 2 project ID、空projectのtasks/map/request、memberとadminのrequest差、会話・契約・map baseline/draft/historyを検査。プレビュー用データの役割と個々の値の重要度は未確定で、認可の実証ではない。
- 報告（未検証）: C — tests/preview/fixtures.test.ts:86 「approval fixture contains multiple real Human Gate payloads with different targets」: preview fixtureが2 gateを持ちtargetと先頭evidence IDが異なることだけを確認。実際の承認処理を通さない固定サンプルの多様性チェックで、製品回帰の直接検出価値は低い。ただしプレビュー上の複数表示を維持する必要が別途明示されれば再評価。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:93 「approval projections follow the selected role in detailed and dashboard task data」: 3 roleについてwaiting/review taskと2 gateのawaiting、approver、project IDを照合。preview内のrole切替に意味はあるが実認可を実行せず、preview契約としての重要度が未確定。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:120 「participant fixture contains only public role data for the settings member response」: 3件の固定 participant 完全一致とemail/invite/credential文字列不在。固定名は内部fixture詳細だが、公開用データに限定する狙いもあり一次分類は保留。文字列検査は実データ全般の秘密漏えい防止を保証しない。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:130 「empty and failure fixtures are explicit API states」: VIEWERのemptyでEMPTY・task/gate 0、failureでERROR・task 7を確認。プレビューの画面状態に関係するが、それを安定した公開契約・重要フローとする根拠は未確定。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:141 「settings fixtures expose versioned automation and one owner-scoped Runner per role」: 3 roleのautomation値、runner状態・role間ID重複なし、distribution、parser成功とID/URL一致、相対dmg URLを確認。parserとの接続はあるが実API・実owner分離の検証ではなく、個々の固定値の必要性は未確定。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:173 「project settings access is Admin-only」: preview helperがadmin true、member/viewer falseを返すことを確認。tests/preview/server.ts:577,589 で利用されるが、これはpreview serverの振る舞いであり実Control Planeの認可保証ではない。preview環境の意義を確定できず保留。
- 報告（未検証）: U — tests/preview/fixtures.test.ts:179 「fixture text contains synthetic identifiers only」: catalogのシリアライズに秘密らしい語、指定のsynthetic PR以外のHTTP URL、特定形式のローカルパスがないことを検査。限定的な漏えい・非合成データ防止策だが網羅的な秘密検出ではなく、CI保証としての位置付けは未確定。
- 報告（未検証）: B/E/Fはいずれも主分類なし。同一入力境界・観測結果・故障を検出する特定の代替、費用の大きい実境界の重複、互換・動的参照を含めた廃止の根拠を確立していない。manual interactionのAは対象ファイルと関連テストの静的検索に基づく判断で、全リポジトリ横断の形式的な唯一性証明ではない。
- 報告（未検証）: 基準5583733c9cd364f7ea29028c2b09e6de6e3f7992は依頼で指定されたもの。現在のHEADや未コミット差分を独立に照合できる読取専用git実行ツールがないため、基準からの変化は未検証。

## Follow-up

- U 8件は、プレビューが維持対象の利用者向け契約か開発補助fixtureかを確認したうえで、同一故障を検出する代替テストを特定して再分類する。
- 現在のHEAD・差分と対象CI実行結果を、必要に応じてコーディネーターが確認する。

# test-audit-web-batch-012 実行Summary

- Task: test-audit-web-batch-012
- Worker: slot-2
- Attempt: e2bb844c-b380-45de-96b4-3e43b83220de
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:00:46.491Z

## 実行結果

静的調査による分類: 17宣言・17実行時ケース。主分類はA 10、U 7、B/C/D/E/F 0。ループはテスト登録ではなく各ケース内の複数入力アサーション。テスト実行・外部接続・変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取: package.json、CI workflow、テスト設定、対象テスト、関連ソースと要件: 実施。テストの実行、CI結果、フルSHAおよび実行時ケース数の実測は未実施。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17 の npm test は dist-test/tests/*.test.js のみだが、.github/workflows/ci.yml:59-71 はその後 dist-test/tests 以下の2階層目以降の *.test.js を find して実行する。tsconfig.test.json:13 は両対象の .ts を含み、render-loader.ts:55-78 はソース解決を補助する。CIが先行チェックを通過した場合に対象となる設計で、実行成功は未確認。実行状態とテスト価値は別軸であり、到達可能性だけでAを意味しない。
- 報告（未検証）: baseline: 会話に示された開始時HEAD短縮値5583733は指定baselineの接頭辞と一致するが、完全なコミットIDや調査時の変更有無は独立検証していない。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:58 A — PRリンクの安全なHTTPS正規形式、番号一致、資格情報・query・fragment等の拒否。通常URL、HTTP、user、user:password、大文字host、番号不一致、番号0、nullも検査。リンク安全境界を直接検出。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:75 U — Project内のtitle/overview/ID検索およびWAITING条件、他Project除外の4結果。利用者向けだが重要フローとしての優先度と同一境界の代替検出は未確定。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:101 U — ALLと公開状態配列との整合・ラベル一致。配列の要素を独立した期待値で列挙していないため、両方が同時に欠落した場合は検出しない。重要度・代替は未確定。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:109 A — 当人に割り当てられた未完了Taskのみ表示し、DONE/CANCELED・他人・ユーザーIDなしを除外。ダッシュボードの重要表示を検出するが、サーバー認可の検証ではない。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:130 U — Gate、Map、operation、confirmation等の複数ラベルと未知状態のfallbackを個別検査。表示上の変更は検出可能だが、全てが重要な契約かは未確定。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:146 A — Cancel後cleanupのタイトル・再試行・手順とoperation state/null表示を検査。復旧操作の案内に関係し、requirements/05-local-runner.md:104 も手動再試行を要求する。実際の再試行動作までは検証しない。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:154 A — サーバーoperationに基づく着手可能・依存待ち・権限情報なし・終了済み表示と解除条件。requirements/04-workflow.md:79 の待機理由・解除条件に関わる。UI投影であって認可判定ではない。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:210 U — Runner、Artifact、Evidence、Validationの表示ラベルと未知Runner fallbackを検査。個々の固定文言の重要性および代替の同等性は未確定。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:221 A — 判断待ち・Runner再接続・CLI Session喪失/失効・配送失敗の回復案内、英語旧形式の変換、内部コード非露出、未知日本語通過を検査。複数アサーションのうち旧形式対応の廃止可能性は別途確認が必要。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:273 A — confirmationの一致時許可と権限なし、Evidenceなし、Snapshot変更、remote commit変更、Runner不明の拒否・stale理由。requirements/04-workflow.md:226,245 のEvidenceとRunner条件に関連。UI上の事前判定でありサーバーの強制を証明しない。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:350 A — confirmation状態変更3種、候補消失・選択不可・baseBranch変更、期待側候補欠落を指定理由で拒否。stale/選択変更による誤送信を検出。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:378 U — 存在する2種類の意思決定のみ列挙、matched承認を非表示、選択/解除/空白拒否を検査。重要操作に関連するが、独自性・重要度は十分確認できない。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:402 A — Map approvalの一致時許可、Evidence欠落、RETURN必須項目不足・充足、baseMapVersion変更の拒否と理由を検査。requirements/08-maps.md:110-118 の承認フローに関連。タイトルのapproverについて独立した不正approver入力はこのケースにはない。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:450 U — RETURNの文字列trim、requiredEvidenceの値と配列参照維持、APPROVE/REJECTのpayload、空白のみのEvidence拒否を併検査。payloadの契約価値と参照同一性という実装詳細が混在し、全体をAまたはCに決める根拠は不足。
- 報告（未検証）: tests/project-dashboard/logic.test.ts:481 U — 競合する拒否条件の優先理由10種と、後続RETURN項目にthrow getterを置く2例。返却理由は利用者表示に影響し得る一方、getter短絡は内部実装の検査で、優先順位の正式契約・独自価値を確認できない。
- 報告（未検証）: tests/project-dashboard/login-page.render.integration.test.ts:18 A — rootを静的描画しログイン見出し、GitHub OAuth開始先、projectsリンクを検査。src/app/page.tsx:1-4 のroot経路を対象とし、requirements/02-project-access.md:50 のログインに関連。実ブラウザやOAuth成功の検証ではない。
- 報告（未検証）: tests/project-dashboard/login-page.render.integration.test.ts:26 A — /loginのGitHub開始先・同一タブ・ログイン文言・projectsリンク1個・不要文言排除を静的描画で検査。重要なサインイン入口と重複操作を観測。:18とはroot対/loginという入力境界および後者固有の観測結果が異なるためBとしない。
- 報告（未検証）: 動的登録なし: logic.test.ts:61-70 の無効URL7件、:104-106 のTASK_DISPLAY_STATES各値、:268-270 の内部コード4件、:361-374 の確認状態3件・候補変更3件、:468-472 のAPPROVE/REJECT、:487-501 の拒否理由10件はいずれも各単一test内のループ。ケース数は増えない。
- 報告（未検証）: :481の10理由はAPPROVAL_MISSING、MAP_VERSION_CHANGED、MATCHING_CHANGED、EVIDENCE_REQUIRED、GATE_REQUIRED、GATE_VERSION_REQUIRED、CURRENT_APPROVER_REQUIRED、ACTION_UNAVAILABLE、COMMENT_REQUIRED、RETURN_REQUIREMENTS_REQUIRED。:350の状態はCONFIRMED、reconfirmationRequired=false、taskState=REVIEW、候補は空・selectable=false・baseBranch変更。
- 報告（未検証）: B/Eは同じ入力境界・観測結果・故障を検出する特定代替を確認できないため付与しない。Cに近い個別assertionが混在してもケース全体をCと断定しない。DはCI実行不能の証拠がなく、Fは互換性と動的参照を含む廃止根拠がない。

## Follow-up

- なし

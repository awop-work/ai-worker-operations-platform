# web-project-settings-errors-review-20261102 実行Summary

- Task: web-project-settings-errors-review-20261102
- Worker: slot-1
- Attempt: 51511b61-9cd7-45c1-8eea-91b2710dc99d
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:37:46.334Z

## 実行結果

Project Settingsのエラー生成・変換・表示と削除時の安全条件を読み取り専用で調査した。簡素化ではコードごとの表示だけでなく、競合時の再取得、認可拒否と障害の区別、削除結果の検証を維持する必要がある。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・要件・直接テスト調査: 完了。テストは実行していない。

## Findings

- 報告（未検証）: 【確認】src/app/project-settings/project-settings-api.ts:209-234のProjectSettingsErrorは、src/app/tagged-error.ts:10-46の凍結されたタグ付きオブジェクトとして生成・判定される。判定はErrorのinstanceofではなく、独自のデータプロパティ_tagと文字列codeを検査する。src/browser/api-client.ts:6-26のBrowserApiClientErrorは別のErrorファクトリとWeakSetによる識別を使うため、両者の識別方法を混同できない。
- 報告（未検証）: 【確認】src/app/project-settings/project-settings-api.ts:1193-1302では操作別に変換が異なる。設定読取の403はACCESS_DENIED、その他はSETTINGS_UNAVAILABLE。自動設定の403/409はACCESS_DENIED/VERSION_CONFLICT。Roleの409とROLE_PERMISSION_SAFETY_REJECTEDはSAFETY_REJECTED、他の409はVERSION_CONFLICT。招待では403とAUTH_CSRF_REJECTEDをCSRF_TOKEN_MISSING、409とINVITE_CONFLICTをINVITE_CONFLICTとして優先する。Repository登録では422のBASE_BRANCH_NOT_FOUND/REMOTE_NOT_ACCESSIBLE、503のBRANCH_CHECK_UNAVAILABLEを維持し、403はACCESS_DENIED、409はREPOSITORY_CONFLICT。Repository解除の409はSAFETY_REJECTED（同:1439-1450）。
- 報告（未検証）: 【確認】削除のHTTPエラーは403またはUNAUTHORIZED/PROJECT_SCOPE_DENIEDをACCESS_DENIED、LAST_PROJECT_ADMINをSAFETY_REJECTED、PROJECT_BUSYをPROJECT_BUSY、REMOVAL_INCOMPLETE/REQUEST_CONFLICT/RETRY_REQUIREDをREMOVAL_FAILED、409またはSTALE_VERSION/名前不一致/DUPLICATE_REQUESTをVERSION_CONFLICTに変換する。優先順位を含め維持する必要がある（src/app/project-settings/project-settings-api.ts:1272-1302）。
- 報告（未検証）: 【確認】src/app/project-settings/project-settings.tsx:113-169、project-removal.tsx:121-140、repository-disconnection.tsx:84はエラーコード別に利用者向けの説明を選ぶ。特に自動設定のVERSION_CONFLICTは表示だけでなく最新設定の再取得を起動する（project-settings.tsx:1265-1297）。同ファイルとproject-removal.tsxはAPI未接続、古いSnapshot、最後の管理者などにもファクトリを直接使う。
- 報告（未検証）: 【確認】src/app/project-settings/project-settings-api.ts:959-1035のmutationPayloadはCSRFを要求し、same-origin cookieとno-storeで送信する。fallbackのHTTPエラー本文はerrorまたはreasonCodeを取得し、statusとともに変換する。src/browser/api-client.ts:111-122のpayload送信は形式を制限したerrorのみを読み、通常のgetはstatusのみを保持する（同:72-74）。注入クライアントとfallbackの差を消す変更では、既存のコード取得と安全な汎用fallbackの挙動を確認する必要がある。
- 報告（未検証）: 【確認】認可と障害は区別される。PROJECT_VIEWの403または無効はアクセス拒否、個別管理権限の403はその操作のみ無効、それ以外の取得障害は権限拒否と断定せず全体を利用不可にする。参加者・招待の読取もdeniedとunavailableを分ける（src/app/project-settings/project-settings-api.ts:1090-1190）。Control Serverが現在のSession・Membership・Roleを検査する要件はai-worker-operations-platform/requirements/02-project-access.md:115,125-133にある。
- 報告（未検証）: 【確認】削除は確認SnapshotのProject名・対象名とVersionを送信し、Protocolで要求と結果の対応を検証してSUCCEEDEDだけを成功扱いにする（src/app/project-settings/project-settings-api.ts:1305-1355,1522-1609）。仕様は完全一致の名前確認、実行中Task等があるProjectの削除拒否、最後の有効なAdminの保護、未完了の削除を成功表示しないことを要求する（ai-worker-operations-platform/requirements/02-project-access.md:127-133、requirements/09-interface-and-artifacts.md:3-5）。
- 報告（未検証）: 【提案】変更境界はProject Settingsのファクトリとその直接利用箇所に限定し、共有のtagged-errorやBrowser API clientを変更する場合は他の利用者への影響を別途確認する。INVALID_RESPONSEとPROJECT_SCOPE_MISMATCH、既存のProjectSettingsErrorの再変換防止、非同期の古い結果を表示しない制御も維持する。
- 報告（未検証）: 【確認】tests/project-settings/api.test.ts:215-271,511-574,704-1025は認可・障害・競合・削除拒否・HTTP本文のマッピングを直接検証する。tests/project-settings/render.integration.test.ts:653-1015,1185-1526,1597-1772は確認、Version競合、最後のAdmin、古い応答、解除失敗と再試行を検証する。変更時は該当テストを更新・実行し、結果を確認する。

## Follow-up

- なし

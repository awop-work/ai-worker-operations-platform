# web-core-decision-inventory-20261116 実行Summary

- Task: web-core-decision-inventory-20261116
- Worker: slot-3
- Attempt: 6c20d5a0-fe26-466e-a966-a27b7a207033
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-16T13:32:16.652Z

## 実行結果

指定3ファイルの主要な状態・操作条件を読み取り専用で調査し、判断が混在する候補を整理した。大きなファイルの出力が一部切り詰められたため、全候補の網羅は未確認。

## 変更Path

- なし

## 検証

- 指定3ファイルの条件検索と主要箇所の読み取り: 実施。テストや実装は依頼条件に従い実行していない。

## Findings

- 報告（未検証）: 【観察】project-dashboard.tsx:257 の projectRead と同:278 の useResource は、有効化、読取結果の状態、キーによる対象識別、最後の正常値の保持、effectの生存期間を組み合わせる。projectRead は disabled → UNSET/SUCCESS/FAILURE → 現在キーとの一致 → lastGoodの一致の順。useResource は effectが無効なら開始せず、応答時にactiveを確認してから結果内の失敗を判定する。整理する場合も別キーのデータやエラーを表示しないこと、同一キーの失敗時に最後の正常値を保持すること、無効化済みeffectの応答を反映しないことを維持する。
- 報告（未検証）: 【観察】project-dashboard.tsx:1317 の MapChangeApprovalPanel の operation は、承認状態、送信中、承認要否、担当者、Gate情報、送信関数、入力妥当性を順に判定する。CLOSED → SENDING → READ_ONLY → EDITING → READY の優先順があり、同:1340付近の送信処理は最新Taskを再取得してから再検証する。判断を分ける場合も状態の優先順位と再取得後の検証・失敗時の更新を維持する。
- 報告（未検証）: 【観察】project-dashboard.tsx:1511 の editableIntegrationConfirmation と同:1565 の submitManualIntegration は、操作可否、確認状態、再確認要否、送信・再取得中、入力妥当性、最新状態への再検証を組み合わせる。null → canConfirm → WAITING → reconfirmationRequired、次に送信可否 → sending → refreshing → 入力検証 → 最新Task再取得 → 最新の操作可否 → 最新入力検証 → 送信の順。担当者変更と状態変更で異なるメッセージを返し、失敗時に再取得を促す動作を保つ必要がある。
- 報告（未検証）: 【観察】project-maps.tsx:575 の analysisStartBlockedReason は、権限、ロード状態、対象選択、実行者、Runnerの取得・識別・状態、開始条件を一つの理由へまとめる。管理者 → ロード状態 → 候補有無 → repository → runner → summary → 利用者 → runnerError → availability有無・ID・status・reason → canStart → baseBranch → readOnly → 最終入力生成の順で最初の理由を返す。各理由の優先順位と文言を変えず、サーバーの最終認可を前提に扱う。
- 報告（未検証）: 【観察】project-maps.tsx:636 の isStartDialogOpen と同:673 の showProgressDialog は、選択中の操作、世代、ロード・エラー状態、表示するダイアログの競合を決める。前者は refresh種別 → dialog version → ready → view → loading → 開始阻止理由、後者は進捗有無 → 利用者の選択 → loading → error → 他ダイアログの順。古い世代の確認画面を表示しないこととダイアログの排他性を維持する。
- 報告（未検証）: 【観察】project-maps.tsx:713 の recoverUnavailableSelection は、対象指定の有無とアクセス拒否を組み合わせて回復経路を選び、再取得後にrequestIdを確認し、管理者かつ対象選択ありの場合だけ分析候補を取得する。未指定またはACCESS_DENIED以外は即エラー、該当時だけ既定表示を再取得し、世代一致後に結果を反映する順。回復時の候補再表示と古い応答の抑止を保つ。
- 報告（未検証）: 【観察】project-maps.tsx:774 の handleDraftReady は、DRAFT_REVIEW、選択RepositoryとProjectの一致、ロード・操作状態、binding単位の重複防止を確認してから、既存Draftの有無とダイアログ表示状態でフォーカス・再取得を分岐する。記載順に早期returnし、重複キーを記録してから既存Draftを確認する。別対象の応答や同一bindingでの重複再取得を抑え、ダイアログを閉じた後のフォーカス回復を維持する。
- 報告（未検証）: 【観察】project-maps.tsx:804 の mapPolling と同:813 の effect は、画面状態、進捗状態、対象識別、実行中要求、世代と選択の鮮度を組み合わせる。view → loading → error → busy → repository → progress状態の順でポーリングを決め、応答時はactive → generation → 選択Repository → 成否の順で確認する。重複要求と古い対象の上書きを防ぐ順序を維持する。
- 報告（未検証）: 【観察】project-maps.tsx:1002 の mutateDraft は、対象・役割・作成者、最新version、操作種別、SUBMIT/CONFIRMの副作用と回復を調整する。view/draft/role → repository一致 → confirm時の管理者・DRAFT作成者、またはsubmit時の役割 → 最新Draft取得 → version比較 → 必要ならSUBMIT → confirmならCONFIRMの順。特にconfirm時のDRAFTは先にSUBMITし、その応答versionをCONFIRMに使うこと、失敗時の再取得と表示を維持する。
- 報告（未検証）: 【観察】project-settings-api.ts:1094 の readCurrentPermissions と同:1335 の getSettings は、必須読取、権限、roleの整合、部分失敗と並行処理を組み合わせる。PROJECT_VIEW読取成功・enabled確認後に追加権限を並列取得し、403は無効権限に変換、それ以外の失敗は早期返却、成功時はrole一致を確認する。getSettingsは必須のsettings/permissionsの失敗を先に返し、members/invitesは各resourceのdenied/unavailableを保持する。早期失敗と部分表示の違いを保つ。
- 報告（未検証）: 【観察】project-settings-api.ts:1193 の inviteMutationFailureMessage と同:1212 の removalMutationFailureMessage は、HTTP statusとサーバー理由を異なる利用者向け回復分類に対応付ける。inviteは403のCSRF → その他403 → 409のINVITE_CONFLICT → その他409の順。removalは403 → 認可理由 → 最終管理者 → busy → 回復失敗理由 → 409 → その他の競合理由の順。分類順と既存メッセージを維持する。
- 報告（未検証）: 【単一検証として区別】project-settings-api.ts:309 の requiredString は一つの文字列形式検証、同:316 の requiredNonNegativeInteger は一つの数値形式検証であり、オペランド数だけを理由に混在候補とはしない。project-maps.tsx:549 の availability比較も世代を更新するための一つの値等価判定として扱う。
- 報告（未検証）: 【提案】上記は動作変更の指摘ではなく、保守性の候補である。整理する場合は各判断に名前を付け、既存の短絡順、エラー分類、再取得やフォーカスなどの副作用を維持する。権限や表示動作を変更する提案はしない。
- 報告（未検証）: 【未確認】出力の切り詰めにより、3ファイルの全文を連続して確認できていない。特に dashboard の表示・補助関数全域、maps の前半と後半の一部、settings API のパーサー群の詳細は網羅的に未確認。スコープ外のimport先、正式要件・Ticket、実行時動作も確認しておらず、上記は確認できたコード上の挙動に限る。

## Follow-up

- 切り詰められた範囲を小分けに読み、残る候補と各判断の順序を確認する。

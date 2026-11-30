# native-error-remaining-persistence-review-20261102 実行Summary

- Task: native-error-remaining-persistence-review-20261102
- Worker: slot-3
- Attempt: 564fec00-59ce-447f-99ed-b920d5ae8c1e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:37:49.765Z

## 実行結果

指定5ファイルのハッシュはすべて一致した。Project ScopeのcodeとCancel Terminalのretryableには本番の汎用メタデータ消費がある。Version Guardの不変条件エラーは直接の組み込みErrorへの有力候補だが、全呼び出し経路と診断処理を追跡できておらず、安全な置換とは確定できない。

## 変更Path

- なし

## 検証

- shasum -a 256 on the five assigned files: 指定された5件すべてがTASK_CONTRACTのハッシュと一致。
- Read-only source and test searches: 実施。契約に従いテスト、コード実行、ネットワーク接続は行っていない。

## Findings

- 報告（未検証）: 観察 — ProjectScopeError: src/control-server/persistence/project-context.ts:75-94でcodeを付けて生成される。src/control-server/persistence/specification-intent-review-repository.ts:92-109,390-392,961-963は汎用Reflect.getでPROJECT_SCOPE_DENIEDを読み、専用のscope拒否に変換するため、codeの削除は分類を変える。tests/unit/project-context.test.ts:17-19,49などは拒否動作とfamily/codeを確認する。requirements/02-project-access.md:111はProject間の分離と情報非開示を要求する。
- 報告（未検証）: 観察 — CancelTerminalApplicationRepositoryError: src/control-server/persistence/cancel-terminal-application-repository.ts:34-81,223-235でcode、field、retryableを作り、同ファイル:545-549,756-760でDB競合をretryableに変換する。同ファイル:255-270,814-824とsrc/control-server/task-assignment/cancel-terminal-transaction-input.ts:91-99はfamily guardを使わずretryableを読む。これを削除すると競合の再試行・分類が変わり得る。src/control-server/task-assignment/cancel-terminal-transaction.ts:240-270はtransaction内の作成と後続処理を囲む。code、field、name、message、causeの全下流消費は未確定。
- 報告（未検証）: 観察 — ProjectRepositoryError: src/control-server/persistence/project-repository.ts:58-95,256-265で入力・不変条件エラーを生成し、同ファイル:968-974で所有権競合を変換、それ以外は再送出する。tests/unit/project-repository.test.ts:348-349は入力エラーのfamilyとcodeを、tests/integration/awop-02-02-project-transaction.test.ts:354-355は所有権競合のfamilyとcodeを検査する。これらのメタデータが本番で不要とはまだ判断できない。
- 報告（未検証）: 観察 — RolePermissionRepositoryError: src/control-server/persistence/role-permission-repository.ts:26-65,151-160で入力・不変条件のcodeとfieldを付与する。tests/unit/awop-09-21-c15-additional-role-read.test.ts:186-205は不正入力時にDB読取を行わないことと、不正な永続行の拒否を確認し、code/fieldも期待する。tests/unit/project-authorization.test.ts:531はfamily identityを確認する。本番の汎用エラー分類・診断経路は未完了。
- 報告（未検証）: 観察 — VersionGuardInvariantError: src/control-server/persistence/version-guard.ts:44-58,151-161は更新件数0をVERSION_CONFLICTの戻り値にし、1以外の予期しない件数を例外にする。tests/unit/version-guard.test.ts:123-149はname、stack、family identity等のメタデータ契約を、同:300-315は件数2の拒否とfamily/codeを検証する。src/control-server/persistence/baseline-draft-repository-transaction.ts:255,269-273の汎用DB分類ではこのcodeはP2002/P2034と一致せずunavailableに変換される。
- 報告（未検証）: 提案 — VersionGuardInvariantErrorは、全production呼び出し元とそこからの汎用code/name/message/cause・診断処理の追跡後、メタデータ消費がなければ、既存の固定メッセージを持つnew Errorへの置換候補となる。更新件数0の競合結果と、件数2以上の例外によるtransaction失敗は維持する。集中検証は件数0・1・2の挙動と、実transactionでのrollbackおよび既存呼び出し元のエラー変換。現段階では安全性を確定しない。
- 報告（未検証）: 未追跡 — ProjectContextは多数の呼び出し元に伝播する。Version Guardはrequest、membership、repository-runner-binding、provider-permission等にも使われる。各familyの全production wiring、外側のgeneric catch、ログ・診断、cause、全関連テスト、プロトコル境界および関連する要件・ADRの網羅的な照合は未完了。名前検索だけを根拠にメタデータが不要とは判定できない。

## Follow-up

- 残る呼び出し元を入口から外側のcatchと診断まで追跡し、Version Guard候補の安全性を確定する。
- Cancel Terminalのretryable、Project Scopeのcodeを維持したうえで、各familyの残るcode・field・name・message・identity・causeの実消費と関連テストを照合する。

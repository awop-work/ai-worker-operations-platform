# test-audit-control-plane-batch-060 実行Summary

- Task: test-audit-control-plane-batch-060
- Worker: slot-1
- Attempt: 84e7066c-9bbb-4303-8b99-57310cef0245
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:53:10.027Z

## 実行結果

静的監査: 宣言11件、通常登録されるケース11件、動的なテスト登録0件。主分類はA 4、D 6、U 1、B/C/E/F 0。DはCI実行状況を示す分類であり、テスト内容の価値とは独立して重なる。テスト実行・ファイル変更なし。

## 変更Path

- なし

## 検証

- 静的閲覧のみ: 対象3ファイル、CI、ビルド設定、テスト探索コード、関連要件・代替候補を確認。テストやコマンドは実行していない。

## Findings

- 報告（未検証）: CI経路: .github/workflows/ci.yml:33-39 → package.json:51-53,22,45 → scripts/quality/run-compiled-tests.ts:44-55,71-85,119-125。tsconfig.repository-remaining.json:96-100 はaudit-event-store.test.tsを明示的にビルドし、unit testはDB gate除外の対象外（scripts/quality/database-gate-test-paths.ts:11-13,126-151）。ビルド成功時の通常CIで5ケースが発見される設計。実行結果は未確認。
- 報告（未検証）: auth-browser-boundary.test.tsとauth-input-validation.test.tsは、CIの3つの出力用tsconfig（tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38、tsconfig.control-plane-tests.json:38-161）に登録されず、テスト名の直接参照も見つからない。tsconfig.json:31-38はsrcのみでnoEmit。よって通常CIでこれら6ケースはコンパイル・実行されないと静的に判断。別の手動実行経路や過去のCI実行履歴は未確認。
- 報告（未検証）: tests/unit/audit-event-store.test.ts:132 [U] append allocates a per-Project sequence on the caller transaction: 同一projectで0→1、行ID、ロック呼出し、返却値freeze、store側にtransaction APIなしを検証。tests/integration/awop-09-10-audit-event-store.test.ts:137-153,185-207にも永続化・連番・同時実行検証があるが、同一mock境界、caller transaction、freeze等の全故障を代替する証拠はなくBと判定できない。ロック回数など実装詳細と重要な連番検出が混在し、独自性は未確定。
- 報告（未検証）: tests/unit/audit-event-store.test.ts:156 [A] the store accepts the Invite narrow port and does not allow OTHER substitution: Invite subject/id/event変換、OTHER拒否と未追加を同一テストで検証。招待監査の分類境界を保護する。
- 報告（未検証）: tests/unit/audit-event-store.test.ts:184 [A] B-04 deletion success keeps only safe post-body-delete metadata: 削除後のartifactメタデータを返却値と保存行で保持しpayloadがないことを検証。保持要件はrequirements/09-interface-and-artifacts.md:214。ただし任意の危険フィールド全般の拒否や実DB削除はこのテストでは証明しない。
- 報告（未検証）: tests/unit/audit-event-store.test.ts:214 [A] database write failures are stable and do not echo database details: create失敗を安定コードに変換し、例外メッセージに指定した秘密文字列を含めないことを検証。すべての詳細やログの秘匿を証明するものではない。
- 報告（未検証）: tests/unit/audit-event-store.test.ts:235 [A] audit lock forwards only serialization conflicts as a safe retry signal: 1登録内でP2010/meta.code=40001とP2034をretryable、P2010/meta.code=23505とP2010/meta.message=40001を非retryableと検証。各例で安定コード、詳細・meta非露出、行未追加を確認し、最後に同コードの偽装エラーも非retryableと検証。4反復は4登録ではなく1テスト。
- 報告（未検証）: tests/unit/auth-browser-boundary.test.ts:27 [D; 内容上A相当] Application Session Cookie keeps fixed browser attributes and server expiry: Cookie名、Path、HttpOnly、SameSite、Secure切替、より早い期限、Domainなし、parse、重複拒否、clearを検証。セッションのbrowser security境界。
- 報告（未検証）: tests/unit/auth-browser-boundary.test.ts:72 [D; 内容上A相当] CSRF uses an independent non-HttpOnly token cookie and double submit check: 32-byte token、Cookie属性とparse、一致の許可、cookie/header欠落・不一致、origin不一致・欠落の拒否、clearを検証。
- 報告（未検証）: tests/unit/auth-browser-boundary.test.ts:147 [D; 内容上U] displayName is preferred and githubAccountName is the only fallback: 表示名優先、null/空白時のfallback、両者利用不可でエラーを検証。外部契約としての独自性や安定した代替は未確認。
- 報告（未検証）: tests/unit/auth-input-validation.test.ts:20 [D; 内容上U] shared identifier and environment validation preserve the existing boundary: identifierとenvironmentの正常値、identifier不正値、environmentの空白を含む値について安定configuration errorを検証。実際の外部入力境界と他テストによる同一故障検出は未確定。
- 報告（未検証）: tests/unit/auth-input-validation.test.ts:39 [D; 内容上U] shared timestamp validation returns a defensive copy and stable errors: 日時コピーと等値、invalid Date/null/文字列の安定エラーを検証。外部契約や独自性は未確定。
- 報告（未検証）: tests/unit/auth-input-validation.test.ts:51 [D; 内容上U] shared opaque material parsing preserves null handling and exact string bounds: 有効文字列維持、undefined/null/空文字/前後空白/NUL/513文字をnullにする境界を検証。実利用経路と代替の同一故障検出は未確定。
- 報告（未検証）: 反復パラメータ: audit-event-store.test.ts:236-241の4組は上記の通り。auth-input-validation.test.ts:24-32はundefined、null、空文字、先頭空白、末尾空白、NUL、513文字；同:46はinvalid Date、null、日時文字列；同:54-62はundefined、null、空文字、先頭空白、末尾空白、NUL、513文字。いずれもテスト本体内の反復であり追加登録なし。
- 報告（未検証）: 分類は証拠のある範囲の暫定判断。B/Eには同一入力境界・観測結果・故障を検出する具体的代替が必要で、今回の候補では立証できないため付与しない。Fは互換性・動的参照を検証した廃止判定ではない。baseline 926772ffe2e8b13644de942190671860012db6c7は提示値で、HEADの独立検証は行っていない。

## Follow-up

- CIから漏れている6ケースについて、内容価値と重複を別途検証した上で、実行対象へ戻すか整理するか判断する。
- audit連番テストの全assertionに対する代替検出を比較し、Uの解消を検討する。

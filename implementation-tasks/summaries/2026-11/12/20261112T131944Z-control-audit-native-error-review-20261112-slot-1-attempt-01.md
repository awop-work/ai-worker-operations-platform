# control-audit-native-error-review-20261112 実行Summary

- Task: control-audit-native-error-review-20261112
- Worker: slot-1
- Attempt: 3e2a0466-f609-4a17-8d20-5875c4d00416
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T13:19:44.331Z

## 実行結果

指定範囲では、直接生成した native Error と外部の identity metadata を使えば、監査エラーの安全なメッセージ、診断分類、既存の retry 判定を維持する設計が可能です。ただし、error-family の identity 実装と指定範囲外の利用者を確認できないため、family の削除が全体として互換であるとは断定できません。

## 変更Path

- なし

## 検証

- 指定された6ファイルと適用可能な下位ガイダンスの読み取り: 完了。契約に従い、テスト、DB、Git、外部サービスは使用していません。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/audit-event-store.ts:28-79 は project scope、transaction、invariant、write、read の5コードと固定メッセージを定義し、defineErrorFamily で生成と identity 判定を公開しています。scope は project 行なし、transaction は非 object、invariant は sequence・ページ・行の不整合、write は lock・lookup・findFirst・create の失敗、read は client 不在または query 失敗に使われます。入力検証・検索要求のパースはそれぞれの呼び出し元から別のエラーを送出し得ます。
- 報告（未検証）: 観察: 同ファイル:125-147 の retry 判定は WeakSet に登録されたラップ済み write error、または構造的な code=P2034、code=P2010 かつ meta.code=40001 を受け入れます。getter が例外を投げる場合は false です。したがって、外部から偽造した P2034 等も retry 対象ですが、write コードと同じ message/code の未登録 Error は retry 対象ではありません。DB 詳細や meta はラップ後に公開されません。
- 報告（未検証）: 観察: 同ファイル:310-316 では create が投げた isAuditEventStoreError 認定エラーだけを同一 object で再送出し、それ以外を安全な write error に変換します。lock、project lookup、findFirst は認定済みエラーも再ラップします。read query は read error、正規化の失敗は invariant error に変換します。認定の厳密な条件、公開 factory が作る object の扱い、name の詳細は、指定範囲外の defineErrorFamily 実装を読めないため確定できません。
- 報告（未検証）: 観察: src/control-server/task-assignment/task-state-repository.ts:1614-1639、1641-1688、1735-1755 は transition、cancel、resume の Serializable transaction を最大3回試行し、共有の isSerializationConflict を使用します。最終的な未知の失敗は安全な repository persistence error に変換されます。cancel の validation diagnostic は捕捉したエラーと transaction failure の object identity が一致する場合に限り通知されます。resume は caller-owned transaction の特定 conflict を先に再送出します。
- 報告（未検証）: 観察: src/control-server/task-assignment/implementation-done-fact-repository.ts:814-849 は監査 append の例外をすべて repository persistence error に変換して transaction から投げます。同ファイル:416-417、891-898 の外側 retry は構造的な P2034 のみを認識するため、監査 append 内の serialization conflict は現状ここでは retry されません。直接 native Error 化に合わせてこの挙動を変えると、単純な振る舞い維持を超えます。
- 報告（未検証）: 観察: tests/load/database-fair-dispatch-cancel-diagnostics.ts:42-94 は認定された監査エラーを AUDIT_EVENT_STORE と code に分類し、message を出力しません。その他の構造的な P数字4桁は DATABASE、それ以外は OTHER です。tests/load/database-fair-dispatch-cancel-diagnostics.test.ts:67-80 は factory 製 write error の分類を確認しますが、偽造監査エラーの診断分類は確認していません。
- 報告（未検証）: 提案: 各 throw 地点で固定 message の new Error を直接生成し、module-private WeakMap にその object と監査コードを登録する。別の WeakSet または WeakMap metadata に retry 可否を登録し、コード取得用の限定 accessor を診断に渡す。create の catch は登録済み identity のみ再送出し、他の catch は現行どおり再生成する。既存の構造的 Prisma conflict 判定と例外処理、transaction 内での throw、および safe message を維持する。Error 自体への code 装飾や message に基づく認可は使わない。
- 報告（未検証）: 未解決の境界: 外部 metadata に移すと Error.code、公開 factory・guard、name の観測可能な契約が変わり得ます。現行 family の正確な identity 規則と、指定範囲外の全利用者・公開契約を確認し、必要な利用者を同時に移行するまで、完全な behavior preservation や削除可能性は確定できません。診断 accessor の登録権限も既存 factory の発行権限と照合する必要があります。
- 報告（未検証）: テストの現状と不足: tests/unit/audit-event-store.test.ts:132-154 は caller transaction と sequence、214-265 は create 失敗の秘匿と lock における P2034／P2010-40001、非対象コード、偽造 write error の非 retry を確認します。追加確認が必要なのは、create・findFirst・fallback lookup の conflict と非 conflict、全5分類と安全な message、認定済み・foreign・偽造 error の各 catch での identity、throwing getter、診断の偽造分類、transaction rollback と最大試行回数、cancel の identity 通知、implementation-done の監査 conflict が現状 retry されないことです。実 DB の rollback／競合確認は指定範囲内の既存テストからは立証できません。

## Follow-up

- 互換性を確定するには、defineErrorFamily の実装と監査エラー export の指定範囲外の利用者・関連する正式要件を読み取り対象に追加してください。

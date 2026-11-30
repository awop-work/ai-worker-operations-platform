# cancel-terminal-error-behavior-review-20261109 実行Summary

- Task: cancel-terminal-error-behavior-review-20261109
- Worker: slot-1
- Attempt: 75525bd1-e3b7-41a8-b84c-91e55a919ccf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-08T18:54:02.434Z

## 実行結果

指定範囲内では、repository の装飾済み Error を単純な Error に置き換えるだけでは retry と rejection の振る舞いを維持できません。安全な置換には両 transaction owner と呼び出し境界の確認が必要です。全 production caller、外部応答、logging、Error family の identity 判定は指定された read scope 外にあり、完全な同値性は判定できません。

## 変更Path

- なし

## 検証

- shasum -a 256 on the three specified source files: 3 ファイルとも task contract の SHA-256 と一致。テスト、実 DB、外部サービスへの接続は実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/cancel-terminal-application-repository.ts:41-83 の factory は Error に code、field、retryable を付与し、field が指定された場合は code に優先して message を決める。normalize 処理は input／project scope error を出し、createInTransaction は同一 operation の一致を既存 record として返し、不一致を identity conflict とする（同ファイル:222-235、771-812）。
- 報告（未検証）: 観察: 同ファイル:238-263、545-549、755-760、814-824 では insert 等の P2034、P2002、23505 を安全な persistence error と retryable=true に変換する。create は直接 code または meta.code、あるいは任意の object の own retryable=true を認識して最大 3 回 transaction を試し、尽きると retryable=false の新しい persistence error を返す。read query の catch は DB conflict も非 retryable persistence error に変換する（:613-643、646-676）。この差も現状の挙動である。
- 報告（未検証）: 観察: 指定範囲での production 呼び出しは、transaction-input.ts:494-524 の application 構築後の normalize と、transaction.ts:84-99、242-245 の normalize、readInTransaction、createInTransaction である。parseRequest 内の normalize 例外と先行 readInTransaction の例外は transaction.ts:269 の catch の外から伝播する一方、createInTransaction の例外は transactionError を通る。repository の create／read は同 repository の公開 port に存在するが、指定範囲内に外部 production caller は確認できない。
- 報告（未検証）: 観察: transaction-input.ts:75-99 と transaction-evidence.ts:40-64 は、同じ DB code 群と own retryable=true を retry 対象とし、transaction family と認識される Error は transactionError がそのまま再送出する。他の retryable error は安全な transaction persistence error に変換され、3 回失敗すると非 retryable persistence error になる。transaction.ts:283-317 の applyCancelTerminal と factory の apply はこの owner を使い、applyCancelTerminalInTransaction 自体は transaction を所有しない。
- 報告（未検証）: 提案: factory と registry を除去する候補として、固定の安全な message を持つ組み込み Error と、許可された限定値だけを含む cause を使い、両 retry owner で必要な分類を明示的に扱う方法を検討できる。ただし cause を標準 Error に付けるだけでは現在の classifier は参照せず、retryable insert が再試行されなくなる。raw DB error を cause に入れてはならない。現在の code、field、retryable、message、identity 判定、直接送出の各観察可能性をどこまで維持する必要があるか、全 caller と Error family の実装を確認するまで同値とは言えない。
- 報告（未検証）: 提案の制約: 現 classifier は factory 発行物に限らず、例えば {retryable:true} や {code:'P2034'} も retry する。新たな cause だけを信用するとこれらの挙動が変わり、逆に cause の文字列だけを信用すると偽装された cause も retry させ得る。任意入力に対する厳密な rejection／retry の保存が必要なら、その分類も維持する必要がある。明示的 result を transaction callback 内で返すだけでは失敗時に commit し得るため、owner の callback 外へ戻る前に安全な Error を throw して rollback を保証する必要がある。result への変更は直接呼び出し側の契約も変える。
- 報告（未検証）: テスト観察: unit test :82-111 は identity の比較と不正 input、:113-153 は transaction runner が直接投げる P2034 からの成功、:176-181 は発行済み transaction error の同一 object 再送出を確認する。repository insert で包まれた retryable error、create 自身の retry と exhaustion、read の非 retry 化、偽装された retryable／DB code、repository error の直接伝播と transactionError 経由の差は、この対象 unit file では検証されていない。
- 報告（未検証）: テスト観察: integration test :204-206 は DB 不在時 skip、:311-315、430-473 は duplicate、通知修復、history／audit／application の重複防止を確認する。:365-395 は audit 失敗後の Task、Reservation、application の rollback を確認するが、application insert 中または insert 後の失敗による history、audit、notification を含む rollback はその箇所では確認していない。Ticket の acceptance criteria :49-54 は全構成要素の原子性と専用 DB の skip なし検証を要求する。
- 報告（未検証）: 未解決: logging、HTTP など外部応答、全 production caller、isCancelTerminalApplicationRepositoryError の identity／偽装判定は指定範囲から確定できない。安全な diagnostics や exact rejection の最終判断にはそれらの read scope と関連する Error family 実装が必要。実 DB と広い境界の検証は最終グループに委ねる。

## Follow-up

- 最終グループで repository の全 production caller、Error family 実装、logging と外部応答の境界を確認し、維持すべき Error の観察可能な契約を確定する。
- 変更候補に応じて既存テストを更新し、repository と transaction owner の retry／exhaustion、非 retry、偽装値、直接 rejection、安全な diagnostics、および application 書き込み前後の失敗時の実 DB rollback を確認する。

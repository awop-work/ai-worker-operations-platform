# request-api-error-identity-design-20261116 実行Summary

- Task: request-api-error-identity-design-20261116
- Worker: slot-1
- Attempt: 5f637454-39f9-4868-a82f-4c88353ae558
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T04:39:42.197Z

## 実行結果

現行の Request API エラーは既に組み込み Error であり、独自 Error クラスではない。発行済みオブジェクトの厳密な識別も取り除くと、注入された例外を含む現在の挙動を完全には維持できない。最小の整理案は、同一性の WeakSet を残し、汎用ファクトリを経由する構築だけを Request API 内の直接的な関数に置き換えること。

## 変更Path

- なし

## 検証

- 指定パッチ、前回 report、対象 Ticket、許可された実装・テスト範囲の静的照合: 完了。指定どおりテスト実行、DB アクセス、外部サービス接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測事実: src/control-server/request/request-api.ts:115 は Error に code と field を付け、src/shared/error-family.ts は WeakSet で発行したオブジェクトそのものを識別する。mapMutationError と mapReadError は発行済みエラーを先に同じオブジェクトで再送出する。特に発行済みエラーに後から code='P2002' が付いても、現行では conflict に作り直されない（request-api.ts:423）。
- 報告（未検証）: 観測事実: HTTP 側は発行元を検証せず code を読む。src/app/api/projects/[projectId]/requests/route-serialization.ts:851 は模造された予約 code も応答に変換し、route-implementation.ts:787 は模造された conflict code でも所有者付き再読込を行う。これらを発行元チェックに変更すると、現在の注入依存の挙動も変わるため、今回の完全な挙動維持とは分けて扱う必要がある。
- 報告（未検証）: 未適用パッチの問題: 公開 Symbol と Error.message による判定は模造可能。例えば code のない Error に公開 origin と NOT_FOUND message を付けると、現行の HTTP 応答は unavailable だが、パッチでは not-found になる。CONFLICT なら create の再読込にも入る。またパッチは発行済みエラーの優先判定を外すため、後から P2002 が付いた本物の扱いも変える。
- 報告（未検証）: 設計上のトレードオフ: 任意の依存先が同じ Error の属性、cause、公開 Symbol、prototype を再現・コピーできる条件では、それらの検査だけで発行済みオブジェクトそのものを識別できない。非公開 Symbol も発行済みオブジェクトから反射で取得・コピーされ得る。独自クラスを使わず厳密な identity を維持するには、WeakSet 相当の発行記録、またはそれと同等の外部状態が必要。
- 報告（未検証）: 提案: request-api.ts:119 の defineErrorFamily 呼び出しを、モジュール内 WeakSet、既存の message・name・code・field を設定する createRequestApiError 関数、WeakSet.has を使う isRequestApiError 関数に置き換える。既存の公開関数、failInput 等、変換先、mapMutationError／mapReadError の優先順を維持すれば、呼び出し元や HTTP／Runner 側の変更は不要。共有 error-family.ts は他の利用先に影響し得るため、この変更では残す。
- 報告（未検証）: 必要な回帰検証: 発行済みエラーの同一参照再送出と P2002 付与時の優先順位、未発行の複製・Proxy・模造 origin／code、未知の依存例外の伝播、Repository／Approval／Reapproval／Version Store と P2002 の既存変換を確認する。HTTP の模造 code と code なし模造 origin の現行応答、および conflict 再読込も固定する。tests/integration/awop-03-01-request-api/database-integration.test.ts の専用 DB 検証では Audit 失敗時の rollback と重複作成を確認する。
- 報告（未検証）: 保護対象: request-api.ts:448 の Requester ownership と存在秘匿、同:563 および同:884 の mutation と Audit を含む transaction を変更しない。対象 Ticket は Requester 限定の取得と Audit 結合を要求している。

## Follow-up

- 実装する場合は、提案した局所変更と回帰テストを行い、専用テスト DB で必須の transaction・Audit rollback 検証を実行する。HTTP 側の既存の code 信頼を変更する場合は、別途その挙動変更を判断する。

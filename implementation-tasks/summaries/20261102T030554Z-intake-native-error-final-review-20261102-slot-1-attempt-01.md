# intake-native-error-final-review-20261102 実行Summary

- Task: intake-native-error-final-review-20261102
- Worker: slot-1
- Attempt: 69386a26-fa0d-4a21-92d9-ec6436141826
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-02T03:05:54.536Z

## 実行結果

3件の未適用パッチは現在のソースに適用可能です。6種類の参照失敗は固定メッセージのnative Errorに統一され、更新後Runnerは旧Protocolと新Protocolの両方を分類できます。一方、逆方向の組み合わせと悪意あるネスト例外に未解決事項があります。

## 変更Path

- なし

## 検証

- git apply --check（Protocol、Runner、Control Planeの各パッチ）: すべて成功。パッチは適用していません。
- 指定された各リポジトリのsrc・tests、Protocolのrunner-api・common、および関連requirementsを検索・照合: 参照箇所と公開exportを確認。テストは実行していません。
- 提供済み検証結果: Protocol 213件とpackaging、Runner 114件、Control 32件の成功は依頼内容に基づきます。Control DB integrationはコンパイル済みで、実行されていません。

## Findings

- 報告（未検証）: 観測: Protocolの6箇所は、project、repository、evidence、質問・回答、repository assessment、impact analysisの参照失敗です。いずれも同じ固定メッセージに置き換わります。形式検証とTask Contract検証は先に実行されるため、複数の不正を含む入力は最初に検出された別の分類になり得ます（runner-api/request-intake-contract.ts:216、:230、:252）。
- 報告（未検証）: 互換性: 更新後Runnerは旧ProtocolのErrorにも同じown messageがあるためINVALID_REFERENCEに分類できます。ただし旧Runnerと新Protocolを同一実行環境で組み合わせると、旧Runnerは削除されるnameとcodeを要求するためINVALID_FORMATになります（awop-runner/src/runtime/cli-adapters/local-cli-adapter.ts:285）。安全停止は維持されますが、表示される失敗理由が変わります。この組み合わせをサポートしない場合は、固定依存と移行順序を明記し、サポートする場合は互換性対策と組み合わせ試験が必要です。
- 報告（未検証）: 悪意あるネスト例外: 更新後のdescriptor取得はtry内ですが、ループ条件の `current instanceof Error` はその外です。INVALID_OUTPUT Errorのcauseに、getPrototypeOfで例外を投げるProxyが渡されると分類処理自体がthrowし、SAFE_STOPPED Resultを返せません。これは既存コードにもある問題で、今回のパッチでは解消されません（awop-runner/src/runtime/cli-adapters/local-cli-adapter.ts:269、:803、:835）。causeの走査全体を例外安全にし、INVALID_FORMATへフォールバックする試験を推奨します。通常のJSON CLI出力からこのProxyを直接生成できるとは確認していません。
- 報告（未検証）: 公開API: RunnerRequestIntakeValidationError型とErrorのname・codeは削除されます。これはユーザー承認済みの変更ですが、runner-api/index.ts:14経由の公開型削除でもあります。指定されたProtocol・Runner・Control Plane・Webのsrcとtestsでは、パッチ対象以外に旧型や旧Error識別への参照は見つかりませんでした。範囲外のConsumer、supported version、固定依存の更新は確認できていません。
- 報告（未検証）: 安全性: 既存のRunner試験は不正入力をPAYLOAD_INVALIDで安全停止し、許可されたcode・field以外の値、合成秘密、参照IDを送らないことを確認しています（awop-runner/tests/unit/request-intake-conversation.test.ts:650）。更新パッチは通常のネストError、無関係なmessage、getter、循環causeを扱いますが、6経路すべての厳密な分類やProxy例外を網羅していません。
- 報告（未検証）: Control Planeは受信時と現在Snapshotの照合後に決定を再検証します（awop-control-plane/src/control-server/request/request-intake-result-ingress.ts:98、:248）。更新対象のDB integrationテストは実行されておらず、実DBでの継続性は未確認です。

## Follow-up

- 旧Runnerと新Protocolを同一実行環境で組み合わせる可能性を確認し、supported versionと移行順序を明記してください。
- Proxyを含むネスト例外の安全停止と、6種類の参照失敗の分類を対象試験で確認してください。
- 必要な専用テストDB環境でControl Planeの対象integrationテストを実行してください。

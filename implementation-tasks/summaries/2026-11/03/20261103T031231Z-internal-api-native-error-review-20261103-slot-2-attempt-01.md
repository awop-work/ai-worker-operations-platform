# internal-api-native-error-review-20261103 実行Summary

- Task: internal-api-native-error-review-20261103
- Worker: slot-2
- Attempt: 2b3ff90c-4110-48cc-a03b-e368cfe2da67
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-03T03:12:31.157Z

## 実行結果

読み取り範囲内では、Internal API の custom Error を native Error に置き換える際、例外から安全に code と field を復元することと、既存の wire error 変換を維持することが両立しない点が未解決です。実装やテストは実行していません。

## 変更Path

- なし

## 検証

- 指定された read_scope に対する rg、cat、nl、sed による読み取り専用調査: Protocol、指定された各 production scope、および requirements を調査。テスト実行と外部接続は契約により行っていません。

## Findings

- 報告（未検証）: 【観測】common/internal-api-contract.ts:91 の factory は Error に code、field、name を付与し、WeakSet への登録で isInternalApiContractError を判定する。fail は各 validation failure をこの factory から throw する。
- 報告（未検証）: 【観測】common/internal-api-contract.ts:345、443 は envelope の shared validator の例外を捕捉し、認証済み SharedContractValidationError の field を request または response の failure に変換する。limit profile は正の安全な整数、payload は JSON 化後の UTF-8 byte 数、schema version は supported list で検証される。request と response の operationId と restoreGeneration の一致も検査される。
- 報告（未検証）: 【観測】common/internal-api-contract.ts:625、645、725 では wire error の code と field を固定 allowlist、message を code ごとの固定値で検証する。toInternalApiErrorPayload は発行済み例外だけの code と field を再検証して変換し、それ以外や不正 metadata を INTERNAL_ERROR にする。tests/internal-api-contract.test.ts:36 は偽装、Proxy、accessor、秘密を含む message と不正 metadata を検査している。
- 報告（未検証）: 【観測】common/internal-api-contract.ts:491、679 の serializer は JSON 処理中の例外を SERIALIZATION_FAILED に変換する一方、内部で発生した発行済み例外を再送出する。JSON.stringify の try 内からの fail を try の外に移せば、その識別目的の guard をなくせる。
- 報告（未検証）: 【観測】指定された control-plane/src/app/api、runner/src/transport、web/src では InternalApiContractError、toInternalApiErrorPayload、Internal API の request/response validator や serializer の直接参照は検索で見つからなかった。ただし scope 外の間接 consumer や配布済み package の consumer は確認できない。
- 報告（未検証）: 【観測】別の実際の API 境界では例外の code が応答を決める。control-plane/src/app/api/runner/v1/messages/route.ts:31 と commands/claim/route.ts:30 は任意 object の code を Reflect.get して固定 code を 400、401、409、503 に対応させる。projects/[projectId]/human-gates/route-serialization.ts:705 は own data property の code で応答を選ぶ。これらは Internal API factory の直接 consumer ではないが、偽装した code が応答分類を変え得る既存の信頼境界である。
- 報告（未検証）: 【観測】control-plane/src/app/api/runner/v1/remote-cancel/results/route.ts:51 は別種の repository error guard を通った例外の code と field を response に出す。guard の発行元と field の安全性は指定 scope 外のため検証できていない。Internal API に同じ例外 metadata 転送を導入する根拠にはできない。
- 報告（未検証）: 【提案】common/internal-api-contract.ts で検証処理の内部結果を明示的な成功／失敗値として扱い、失敗時の code と allowlist 済み field を例外ではなく制御フローで受け渡す。公開の throw API はその結果から固定文言の native Error を直接 throw し、wire response が必要な呼び出し箇所は信頼された失敗結果から createInternalApiError を呼ぶ。例外の message、cause、構造的 code や field から業務分類しない。
- 報告（未検証）: 【未解決】現行の toInternalApiErrorPayload(validateInternalApiRequest の発行例外) は具体的な code と field を返す。native Error、非装飾、発行 registry なしでは、任意例外との発行元識別ができず、この変換を既存シグネチャのまま安全に維持できない。常に INTERNAL_ERROR にする案は wire behavior の変更であり、許可された custom-error API break だけに含まれると断定できない。信頼された結果を返す境界の導入と consumer 移行、または追加の互換性判断が必要。
- 報告（未検証）: 【提案】最小変更候補は common/internal-api-contract.ts と tests/internal-api-contract.test.ts、tests/boundary-entrypoints.test.ts、tests/error-api.types.ts。browser-api/index.ts と runner-api/index.ts は現行の star export が対象のため公開面を確認する。legacy entrypoint も含め custom error の削除を検証し、その他の export は維持する。shared validator の field を安全に維持するため、common/contracts.ts の既存 guard との接続は維持し、共有 Error 全体の移行を勝手に含めない。
- 報告（未検証）: 【提案】テストは正当な wire error の code・固定 message・field、未知例外と偽装・Proxy・accessor の generic fallback、secret/path 非露出、allowlist と余分な key の拒否、UTF-8 byte 境界と無効 profile、非 JSON payload、schema version、request/response の対応、serializer の失敗分類、および公開 entrypoint と型を対象にする。consumer が新しい結果経路を使う場合は、その実際の API 応答と generic code mapping の偽装ケースも検証する。
- 報告（未検証）: 【未解決】正式 Ticket、ADR、scope 外の runtime 呼び出し元、package version と consumer の固定依存・移行状況は確認できていない。requirements/09-interface-and-artifacts.md:63 と requirements/12-acceptance-scenarios.md:99 は特定画面における安全な理由 code と絶対 Path・Raw Log・Secret の非表示を要求するが、Internal API 全般の wire 仕様の代替根拠にはならない。

## Follow-up

- toInternalApiErrorPayload の既存の具体的な変換を維持するための信頼された結果 API と consumer 移行を、許可された変更範囲に含めるか決定してください。含めない場合は、例外からの変換結果を INTERNAL_ERROR に変える wire behavior の変更について判断が必要です。
- 正式 Ticket・関連 ADR と、指定 scope 外の consumer および固定依存の確認結果を提示してください。

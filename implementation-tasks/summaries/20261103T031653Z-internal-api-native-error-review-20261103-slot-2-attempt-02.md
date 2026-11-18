# internal-api-native-error-review-20261103 実行Summary

- Task: internal-api-native-error-review-20261103
- Worker: slot-2
- Attempt: 7e505a98-71e3-496f-91f6-f39ae443c8f6
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-03T03:16:53.432Z

## 実行結果

調査した実装では、native Error に置き換えるだけでは認証境界のエラーコードと field が変わる。検証結果を例外とは別に安全な値として渡す移行が必要。公開 mapper の互換性と調査範囲外の consumer は未確定。

## 変更Path

- なし

## 検証

- 読み取り専用の rg、nl、sed による指定範囲の調査: 実施。契約に従いテスト、実装、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察: protocol/common/internal-api-contract.ts:91–140 の factory は code、field、name を Error に付与し、WeakSet の発行済み判定を使う。fail は検証失敗を投げ、:725–736 の mapper は発行済み例外だけを固定メッセージの payload に変換する。偽装例外や不正な metadata は INTERNAL_ERROR に落ちる。
- 報告（未検証）: 観察: 同ファイルの検証は exact な data property と既知 field、正の安全整数の limit、JSON 化後の UTF-8 byte 数、schema version を確認する。:645–674 は wire error の code、固定 message、field を検証し、:679–710 は JSON のシリアライズとデシリアライズを行う。:516 と :689 の再送出は try 内の自前失敗を区別するために guard を使う。共有 Envelope 由来の field も共有 validator の認証済みエラーから変換される。
- 報告（未検証）: 観察: control-plane/src/control-server/api/internal-api-auth.ts:304–309、476–480、501–515、585–598 では Browser と Runner の認証前に serialize → deserialize を行い、失敗した code と field を denied.error に反映する。検証時には request がないため response envelope は付かない。認証・scope 拒否は別の固定エラーを使い、正規化済み request がある場合だけ安全な response を作る。tests/integration/awop-09-01-auth-scope.test.ts:383–424 は unsupported version とサイズ超過のコード、および認証前に拒否する順序を確認している。
- 報告（未検証）: 観察: control-plane/src/auth/server-production-runtime.ts:970–985、1011–1013 は validator を request composition と runtime owner に渡す。src/control-server/request/request-production-composition.ts:835–843 と src/auth/server-runtime-owner.ts:531–552、src/auth/server-bootstrap.ts:605–640 はそれぞれ limit を束ねて注入する。src/app/api/projects/[projectId]/requests/route-implementation.ts:709–723 の POST は例外の内容にかかわらず固定の invalid response を返す。認証と認可の順序は保持する必要がある。
- 報告（未検証）: 観察: control-plane/src/app/api/projects/[projectId]/requests/route-serialization.ts:851–876 の汎用 mapping は任意例外の code を読み、既知の REQUEST_API_* 値で HTTP response を選ぶ。route-implementation.ts:149–178 にも同様の分岐がある。一方、上記 envelope 検証 catch はこの mapper を経由しない。調査した経路では Internal API code がこの mapper に直接渡る証拠はないが、他の汎用 catch や未調査 consumer への伝播は未確定。
- 報告（未検証）: 提案: Protocol の検証・シリアライズの中核で成功値または固定 union の code・field を持つ失敗値を明示的に返す。信頼できる検証分岐だけが失敗値を生成し、外部の getter、Proxy、toJSON、JSON 処理から投げられた値はその場で固定の適切な失敗へ変換する。既存の throw 型 API はこの結果を使い、失敗時に固定情報だけを含む native Error を投げる。認証 middleware は例外を分類せず結果を受け、既存の createInternalApiError で wire payload を生成する。認証前の wire 正規化、失敗順序、limit と field は維持する。
- 報告（未検証）: 提案: factory、alias、guard、発行 registry とそれらの export・型テストを削除し、serialize の try 内で自前の失敗を投げない構造にする。unknown 例外の code、field、message、cause を読んで分類しない。これにより lookalike、Proxy、accessor、秘密値で wire code を偽装できないようにする。
- 報告（未検証）: 未解決: 既存の公開 toInternalApiErrorPayload は発行済み例外から code・field を復元する契約を持つ。registry、装飾、例外内容による分類をすべて禁止したまま、任意の native Error からその挙動を保持することはできない。内部 caller は結果値へ移行できるが、公開 mapper の意味変更・削除が許可された custom-error API break に含まれるか、外部 consumer と移行方針の確認が必要。調査した runner/src/transport と web/src に明示的な factory・guard 参照は見つからなかったが、指定範囲外の consumer は確認できていない。
- 報告（未検証）: 提案する最小テスト: Protocol の既存 tests/internal-api-contract.test.ts で各 validation・serialization failure の code、field、順序、限度値、wire round-trip を結果 API に対して維持し、throw API が native Error を出すことを確認する。偽装 code、Proxy、accessor、toJSON が投げる秘密情報、循環値、stateful toJSON を含めて秘密値の非露出と固定 fallback を確認する。boundary-entrypoints.test.ts と error-api.types.ts は削除・追加した公開 API に合わせる。Control Plane では auth-scope の Browser／Runner の拒否コードと認証前順序、production composition の注入、Request POST の固定 invalid response と汎用 code mapping の既存 HTTP response を回帰確認する。

## Follow-up

- 公開 toInternalApiErrorPayload の意味変更または削除が承認済みの custom-error API break に含まれるか確認し、範囲外 consumer の移行と互換性 evidence を確定する。

# cp-c3-conversation-parity 実行Summary

- Task: cp-c3-conversation-parity
- Worker: slot-1
- Attempt: 21331ba9-5fa2-4aa0-a978-301f3f26c8ce
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T11:23:31.062Z

## 実行結果

固定旧版 26d945574c212d03804845a25b5774eaf7e9a23f と現行 Rust の会話入口を静的に照合した。delivery の不正 JSON に応答差の候補を1件確認したが、局所実行による再現と承認・結果読取のエンドツーエンド照合は未完了。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d945574c212d03804845a25b5774eaf7e9a23f^{commit}: 指定コミットの存在を確認。
- git show と rg による指定範囲の静的照合: delivery、結果読取、承認入口と旧版 integration test を確認。サービス起動、DB 操作、実行テストは行っていない。

## Findings

- 報告（未検証）: 観察・差の候補: POST /api/runner/v1/conversation/delivery または /results に不正 JSON 本文「{」を送ると、旧版の src/app/api/runner/v1/conversation/delivery/route.ts:29,65 は JSON 解析例外を共通エラー処理へ渡し、route-support.ts の既定分岐で 503 REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE を返す。一方、現行の crates/awop-control-plane/src/runner_conversation_delivery.rs:48 は解析失敗を Contract に変換し、runner_conversation_claim.rs:59 の定義では 400 RUNNER_CONVERSATION_CONTRACT_INVALID を返す。両方とも認証・DB アクセス前に到達する。最小の局所検証は、各実装の route handler に不正 JSON の Request を渡して status と error を比較すること。現時点ではコード上の差であり、実行再現は未確認。
- 報告（未検証）: 観察: 正常な JSON の delivery 検証では、旧版と Rust とも INVALID_FORMAT と INVALID_RESULT/INVALID_PAYLOAD を 400、それ以外の検証失敗を 503 に分岐する。結果送信と結果読取の入口はともに send の result=1 で切り替わり、Rust の delivery と results は同じ handler に接続されている。これらの入口の分岐に関しては、上記以外の差を確認していない。
- 報告（未検証）: 観察: 旧版の src/control-server/request/request-conversation-history.ts と Rust の crates/awop-control-plane/src/request_conversation_read.rs は、DUPLICATE を会話返信から除外し、SAFE_STOPPED と保存保留通知を表示する。CLI 承認入口は旧版 src/app/api/runner/v1/conversation/approval/route.ts と Rust crates/awop-control-plane/src/runner_conversation_context.rs:327 に存在する。ただし、この確認だけでは承認状態遷移や結果の永続化の同等性を保証できない。
- 報告（未検証）: 確認対象外・未確認: 旧版の主要 transport 実装は指定 read_scope 外の src/control-server/runner-transport にあり、その内部処理と production wiring は読んでいない。DB を使う競合、失効、承認の永続化、保存済み結果の再読取、および実行による再現は検証していない。

## Follow-up

- 完了した比較報告にするには、旧版 src/control-server/runner-transport の関連ファイルを読み取り範囲に追加し、DB を変更しない handler 単体検証の実行可否を明示する必要がある。DB を伴う承認・結果読取の再現は、現在の DB 変更禁止条件下では実施できない。

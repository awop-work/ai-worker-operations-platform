# audit-conversation-store-identity-dec03 実行Summary

- Task: audit-conversation-store-identity-dec03
- Worker: slot-1
- Attempt: 1c181f55-8177-4935-aae5-d359a618ae8f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T16:15:42.224Z

## 実行結果

旧TypeScriptの命令保存・再送時の内容比較と、Rustの結果再送時のJSONB比較および関連テストを特定した。Rustの通常命令の全保存経路について、旧実装との一対一の対応は確認しきれていない。

## 変更Path

- なし

## 検証

- 対象ソースと移植照合記録の読み取り: 実施。ファイル変更、外部接続、テスト実行はしていない。

## Findings

- 報告（未検証）: 観測: src/control-server/request/request-conversation-store-contract.ts:53-73 の stableRequestConversationJson は、オブジェクトのキーを再帰的に localeCompare で並べて文字列化し、配列の順序を維持する。JSONBがオブジェクトのキー順を変えても、内容の同一性を比較するための関数である。
- 報告（未検証）: 観測: src/control-server/persistence/request-conversation-operation-repository.ts:462-490, 514-527, 1344-1371 の binding 付き保存では、既存行または一意制約の競合後の行に対して識別子、command digest、Runner binding を検査し、最後に保存済み命令と入力命令全体を stableRequestConversationJson で比較する。不一致は identity conflict となる。同ファイル:567-582 の binding なし save も既存命令全体を比較し、不一致を拒否する。
- 報告（未検証）: 観測: src/control-server/request/request-plan-control.ts:458-463, 1160-1184 は、同じ識別子・操作の再送で payload を同関数により比較し、一致時に REPLAY を返す。同ファイル:2324-2343 は検証済みの既存結果と受信結果全体を比較し、不一致を duplicate とする。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_conversation_delivery.rs:208-256 は認証済みの命令・binding と結果を突き合わせ、既存結果の識別子と result を PostgreSQL JSONB の等値演算で比較する。適用済み結果では JSONB の内容一致と保存 digest の検査により DUPLICATE を返す。配列順は区別し、オブジェクトのキー順は区別しない。
- 報告（未検証）: 観測: crates/awop-control-plane/src/conversation_legacy_digest.rs:306-365 は通常の結果を再構成した形式で digest 化し、plannedImpact の beforeState／afterState がある場合は受信 wire からその部分を取得して旧TypeScriptの直列化順を反映する。同ファイル:368-378 では、その状態を含む保存済み結果の digest はJSONBからキー順を復元できないため、64文字の小文字16進形式を検査する。内容の再送比較は前記JSONB等値判定による。
- 報告（未検証）: 観測: Rustの通常CLI命令は crates/awop-control-plane/src/request_conversation_cli_write.rs:84-92, 202-232 で保存済み digest、binding と、操作・text・questionId 等の選択された入力項目を比較する。同じく Web 命令の挿入は request_conversation_write.rs:523-560 にあり、挿入競合を PlanConflict とする。これらだけでは旧共通保存関数の全呼び出しとの等価性は断定できない。
- 報告（未検証）: 観測: Rustの既存テスト conversation_legacy_digest.rs:438-473 は plannedImpact の旧TypeScript digest とキー順変更による digest の違いを検査する。request_initial_plan_store.rs:443-445, 643-686 のDBテストは、適用後に状態オブジェクトのキー順を変えた再送が DUPLICATE になることを検査するが、隔離PostgreSQL fixture を要する ignore 付きテストである。今回の実行結果はない。
- 報告（未検証）: 観測: 移植照合記録 docs/migrations/rust/2026-11-30-parity/case-oracles.tsv:2332, 2792 は、固定コミット 26d9455／81a55d6 の旧テスト tests/unit/awop-09-21-c2-request-plan-control.test.ts:725 と tests/unit/request-intake-result-ingress.test.ts:282 を、それぞれ命令の識別子による再送と保存命令・Runner binding の検査対象として列挙する。記録の列挙自体はRustで同一ケースが成功した証拠ではない。
- 報告（未検証）: 観測: 非JSONのJavaScript値は通信JSONと分けて扱う。旧関数は bigint を文字列風に符号化し、undefined等には文字列へのフォールバックがあり、非有限数は JSON.stringify の結果を使う。一方、Rust側の serde_json::Value や PostgreSQL JSONB はそれらのJavaScript固有値を通信JSONとして表現しない。これらを通信入力で発生する差異と断定する根拠は確認していない。

## Follow-up

- 通常命令のRust側の各保存・再送経路と旧 save／saveCommandRecord の対応、および各経路の既存テストを追加照合する必要がある。

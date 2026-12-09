# review-protocol-p1-wire-order 実行Summary

- Task: review-protocol-p1-wire-order
- Worker: slot-1
- Attempt: a5f53442-19c2-4346-801a-243214146c59
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T01:32:04.283Z

## 実行結果

Rust Runner の通常経路、Journal と Control Plane の再送判定をソース上で追跡した。保存済み結果の再送では Planned Impact の入れ子のキー順が APPLIED 前の legacy digest に影響する。実際の serde_json の Map 構成と TypeScript 側の Planned Impact validator は指定された読取範囲から確認できず、順序喪失の断定と旧入力全体の適否判定は未完了。

## 変更Path

- なし

## 検証

- 指定されたソースと関連 requirements の読み取り、文字列検索: 実施。契約の制約に従い、ビルド、テスト、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測: 承認済み TASK_PLAN の通常経路では、Codex はイベント内の agent_message text を文字列として返し、Claude は出力を serde_json::Value に解析する。approved_plan::decode は文字列を serde_json::from_str で Value に解析し、proposal を結果へ組み込む。structured_output が直接オブジェクトの場合は Claude の外側の解析時点、文字列の場合は decode 時点が、入れ子の JSON が Value の Map 表現に初めて変換される箇所である。Map が挿入順を保持しない構成なら、ここで元の非整数キー順が失われる。根拠: runner/crates/awop-runner/src/cli_adapters/codex.rs:16、claude.rs:25、approved_plan.rs:4、mod.rs:219。
- 報告（未検証）: 観測: 新規結果は送信前に Journal へ保存され、再送時は保存結果を再利用する。Journal は version 1 文書を Value として読み込み、Value の JSON 表現として保存するため、再起動の有無にかかわらず各 load で Map 構成に従う。旧 TypeScript Journal は JSON.stringify/JSON.parse を使うため、旧ファイル中には非整数キーの順序が残り得るが、Rust の Store::load はそれを Value に変換する。既に順序が失われたファイルから元の順序を復元することはできない。根拠: runner/crates/awop-runner/src/conversation/journal.rs:49、:95、:130、:152、conversation/host.rs:400、:488、src/runtime/runner-conversation.ts:302、:374。
- 報告（未検証）: 観測: Sender は session 情報に result を追加して契約検証後、Rust Protocol の serialize_runner_conversation_result_delivery を呼ぶ。同じ共通 serialize は公開 result serializer と result-delivery serializer の両方で Value を serde_json::to_string し、次に JS JSON stringify 相当の処理を行う。後段では Value に取り込む前に失われた順序を復元できない。Control Plane は envelope や proposal 等の既知フィールドを TypeScript の順序で再構成する一方、beforeState / afterState は送信 wire の RawValue を使う。したがって送信側メタデータのフィールド順と、利用者が与える state 内の順序は区別すべきである。根拠: runner/crates/awop-runner/src/transport/conversation.rs:96、protocol/crates/awop-protocol/src/rules/runner/conversation_delivery.rs:317、:327、:337、control-plane/crates/awop-control-plane/src/conversation_legacy_digest.rs:23、:265、:310。
- 報告（未検証）: 観測: Control Plane は既存行について identity、Runner/session/generation と JSONB result の一致を先に確認する。APPLIED 前は incoming legacy digest と保存 digest の一致が必要で、PROCESSING が有効期限内なら unavailable。APPLIED 後、Planned Impact を含む結果は JSONB の内容が等しく保存 digest が64桁の小文字 hex なら DUPLICATE となり、incoming digest と比較しない。状態の内容変更は conflict。順序変更後の APPLIED duplicate と内容変更の conflict は既存テストにも記載されている。根拠: control-plane/crates/awop-control-plane/src/runner_conversation_delivery.rs:233、:237、:252、conversation_legacy_digest.rs:368、request_initial_plan_store.rs:702。
- 報告（未検証）: 観測: protocol/crates/awop-protocol/src/rules/js_json.rs の独自パーサは文字列を UTF-16 code unit として扱い、孤立 surrogate のエスケープを表現できる。一方、Rust Runner の通常 provider 出力、Journal、公開 conversation serializer は serde_json::Value と Rust String を通るため、孤立 surrogate を持つ JSON 文字列をそのまま表現できない。Control Plane の RawValue 抽出があっても、その前段の delivery の Value 解析・検証を通過できるとは限らない。TypeScript の JSON.parse / JSON.stringify は孤立 surrogate を表現できるが、Planned Impact validator 自体は runner-api/runner-conversation-contract.ts:18 で範囲外の別ファイルから import されており、旧有効入力として受理されるかは未確認。
- 報告（未検証）: 提案: 順序保持が必要と確認された場合は、通常 provider の最初の JSON 解析から Journal の保存・再読込、送信まで state の順序を維持する。旧 version 1 Journal も、まだファイルに残る順序を読み取れる必要がある。公開 Rust result と result-delivery serializers の両方を対象にし、JS の整数インデックスキー順や文字列・数値の正規化を維持する。既存 API が Value のみを受け取る以上、呼出し前に失われた順序は serializer 単独では修復できない。新旧入力と Consumer の移行条件を明確にし、APPLIED 前の digest 照合や内容一致の検査を単に緩和しない。
- 報告（未検証）: 提案する局所受入ケース: 合成の TASK_PLAN に beforeState={"z":{"b":1,"a":2},"2":0,"1":0} を含め、Codex の文字列出力と Claude の structured_output / 文字列出力それぞれから初回送信および Journal 再読込後の送信を捕捉し、TypeScript serializer と state の JS 順序・digest を照合する。旧 version 1 Journal の非整数キー順を保持した fixture からも同様に再送する。異なるメタデータ順は digest に影響しないこと、APPLIED 前の順序変更は conflict、APPLIED 後は同一 JSONB なら duplicate、state の値や配列順の変更は conflict であることを確認する。孤立 high/low surrogate を値とキーに含む旧入力について、TypeScript validator、Rust provider/Journal/serializer、Control Plane の各境界の受理・拒否を別々に確認する。これらは未実行の提案である。

## Follow-up

- serde_json の実際の feature 統合と Map の順序を確認できる Cargo manifest / lockfile、および TypeScript Planned Impact validator と関連 schema を読取範囲に追加する。
- 旧 TypeScript 保存結果の正式な互換性要件と、APPLIED 前の旧 digest の移行方針を確認する。孤立 surrogate を許容する必要がある場合は、Value 境界を越える表現と Control Plane の入力・永続化境界を別途調査する。

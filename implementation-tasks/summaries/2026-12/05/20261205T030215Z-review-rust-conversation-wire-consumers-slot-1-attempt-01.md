# review-rust-conversation-wire-consumers 実行Summary

- Task: review-rust-conversation-wire-consumers
- Worker: slot-1
- Attempt: d758c482-32db-4635-815f-932b744bf87f
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T03:02:15.489Z

## 実行結果

初回の provider 出力では Planned Impact state の作成順が失われ、公開 Rust serializer も TypeScript の返却順を再現しない。保存済み Runner journal の既存順序を使う再送経路は確認できた。完全な旧公開契約の互換性には順序と UTF-16 code unit を保持できる入力境界が必要だが、指定範囲では Planned Impact validator の旧入力全体と、実際の PostgreSQL 設定・旧依存 revision の挙動を検証できない。

## 変更Path

- なし

## 検証

- 指定されたローカル snapshot のソース、Cargo.lock、Ticket を読み取り、各 repository の HEAD を確認: 読み取りによる静的調査。テスト、ビルド、DB 接続、外部接続は実行していない。

## Findings

- 報告（未検証）: 対象 revision: protocol HEAD eaacd145ee06f1aa9df8fdc32804e6f928b8a768、runner HEAD 1699715a3367d5f2b5e7314d115b98911a1da718、control-plane HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8、spec HEAD 1b4d7967a89e55a57ed8a07c58ef19822430d8a9。runner/Cargo.lock:47-49 は protocol の別 revision 37b68809a00e7fb0ffc5947f1807f5a3bfac3167 を固定しているため、現 protocol HEAD の実装がそのまま Runner に組み込まれているとは断定できない。
- 報告（未検証）: 公開順序: protocol/runner-api/runner-conversation-contract.ts:1456-1468 は identity を version、operationId、idempotencyKey、projectId、requestId、contractVersionId、requestVersion、contractVersionNumber、entryPoint、actor、operation の順に構築する。:1516-1521 は commandKind と payload を続け、:1593-1598、:1608-1615、:1640-1647 は resultKind、resultId、status と payload または reasonCode／validationFailure を構築する。:1883-1887、:1906-1910 は version、runnerId、sessionId、restoreGeneration、command または result の順、:1991-2010 は同 binding に operationId、idempotencyKey、status、resultId または reasonCode を続ける。:2057-2103 の5 serializer はそれぞれ、この parser の返却値を JSON.stringify する。
- 報告（未検証）: 現 Rust の5 serializer は protocol/crates/awop-protocol/src/rules/runner/conversation_delivery.rs:81-97,317-346 で Value の clone／正規化結果を serde_json::to_string し、その後 JS stringify 相当に通す。Cargo.lock:808-818 と runner/Cargo.lock:1255-1265 の serde_json 依存に preserve_order の indexmap がなく、通常の Value map はキー順になる。したがって command、result、両 delivery、response の既知フィールドも TypeScript の構築順と byte 単位で一致しない。JS の整数 index キー整列は js_json.rs:256-267,390-400 で後処理されるが、失われた非整数キーの入力順は復元できない。公開 serializer の byte 列を比較・hash する利用者には observable な互換差がある。
- 報告（未検証）: 既知フィールドと任意 state は別に扱う必要がある。TypeScript は protocol/runner-api/runner-conversation-contract.ts:1263-1313 で task を taskKind、plannedImpact、goal、title、taskId、dependsOnTaskIds の順に再構築し、各 impact を外部 validator に渡す。control-plane/crates/awop-control-plane/src/conversation_legacy_digest.rs:115-143,245-278,310-365 は既知フィールドを旧順に再構築し、beforeState／afterState だけを受信 wire の RawValue から取得する。従って envelope の順序差それ自体がこの Control Plane の digest 差になるとは限らず、state 内の非整数キー順は digest に効く。
- 報告（未検証）: 初回 Codex は runner/crates/awop-runner/src/cli_adapters/codex.rs:16-34 で event の text を String として取り出し、その JSON 本体を approved_plan.rs:15-16 で初めて Value 化するときに state 順を失う。Claude structured_output は claude.rs:25-27 で外側全体を Value 化するときに失い、文字列 result の場合は外側解析後 approved_plan.rs:9-16 の内側 JSON 解析時に失う。両者は cli_adapters/mod.rs:214-226 の承認済み plan 経路を通る。初回は transport/conversation.rs:97-110 で raw 補修なしの serializer 出力を送る。
- 報告（未検証）: 保存済み replay は既修正: runner/crates/awop-runner/src/conversation/journal.rs:85-96,111-125,181-198 は検証した Value と保存 entry の RawValue を併用し、host.rs:375,417 と runtime/installed_conversation.rs:557-575 が raw を運ぶ。transport/conversation.rs:112-166 は raw の内容が検証済み result と一致することを確認したうえで Planned Impact の両 state のみを置き換える。これは旧 journal に残っている順序の再送を保護する一方、初回の結果は journal.rs:158-177 で既に Value から保存されるので、初回に失った順序は回復できない。
- 報告（未検証）: Control Plane の observable な結果: runner_conversation_delivery.rs:208-258 は認証された command と result の対応、既存行の identity と JSONB 内容を確認する。APPLIED 前は incoming digest が保存 digest と違えば conflict、同じで有効な PROCESSING lease があれば unavailable。APPLIED 後は Planned Impact を含む同一 JSONB と形式の正しい保存 digest なら、state のキー順が異なっても DUPLICATE である。値や配列順が異なれば conflict。request_initial_plan_store.rs:702-754 は APPLIED 後の順序変更と内容変更をテストとして記述する。新規初回配送では並べ替え後の順序で digest が保存されるため、単独で直ちに重複 conflict が起きるとは言えず、旧 pending receipt との照合や公開 byte 互換性に影響する。
- 報告（未検証）: UTF-16: TypeScript の protocol/runner-api/runner-conversation-contract.ts:475-480,1047,1069 は通常の会話 text に lone surrogate を禁止していない。JavaScript の文字列はそれを保持し JSON.stringify は escape できる。Rust の serde_json::Value／String は不正な Unicode scalar を保持できないので、既存の &Value 公開 parser／serializer だけではこの旧入力の round trip を表現できない。protocol/crates/awop-protocol/src/rules/js_json.rs:6-11,36-78,228-249 の内部 JSON 表現は UTF-16 unit として lone surrogate を保持・escape できるが、現 public conversation API はその前に Value に依存する。会話 text について旧公開動作を維持するなら、lossless な公的入力・検証表現が必要であり、順序だけの preserve_order 有効化では足りない。
- 報告（未検証）: PostgreSQL JSONB は Unicode escape を格納可能な文字へ変換する際、対応しない high／low surrogate を拒否し、U+0000 も拒否する。ペアになった surrogate は有効な Unicode scalar として扱われる。ただし今回 DB 接続と外部公式資料の参照は許可されておらず、対象環境の設定や実際のエラーは未確認。現 Rust Control Plane は runner_conversation_delivery.rs:43-50 で JSONB 操作より前に serde_json::Value 化し、失敗を Failure::Unavailable に写す。lossless public serializer により lone surrogate を出力できても、現配送経路で永続化成功を約束してはならない。置換・削除による黙った修復は内容や digest を変えるため安全ではない。
- 報告（未検証）: 提案する共有境界: Protocol で検証済みの lossless JSON 入力／出力を設け、既知フィールドは旧 parser の構築順、任意 state は入力の JS property order、数値・文字列は JS stringify 規則で直列化する。Runner は Codex text／Claude structured_output と text の最初の解析から同じ lossless 情報を保持し、初回送信と journal 保存に使う。既存 Value API は既存 consumer 用に残し、既に失われた順序や surrogate を復元できない制約を明示する。raw と検証済み内容の一致を維持し、pending digest 判定を緩めない。実装範囲・consumer の固定 revision 更新と、DB 非格納文字の明示的な拒否位置・エラー契約は別途決定が必要。
- 報告（未検証）: 提案テスト群: 5 serializer すべてについて TypeScript parser の返却順・optional fields・拒否入力と byte 比較。TASK_PLAN は複数 task／impact と nested beforeState／afterState、整数 index 1・2・4294967294 と非 index 01・4294967295、配列、数値、duplicate key を含め JS の意味で比較する。Codex text、Claude structured_output／text の各 fresh first send と保存・再読込 replay、旧 version 1 journal の順序保持、内容不一致 raw の拒否を対象にする。
- 報告（未検証）: 提案テスト群: pending receipt は同一内容・同一 digest の再送、非整数キー順変更の conflict、稼働中 lease の unavailable、内容・配列順変更の conflict を確認する。APPLIED は同一 JSONB の順序変更で DUPLICATE、内容・配列順変更で conflict、保存 digest が不変であることを確認する。両 provider と初回／replay を組み合わせる。
- 報告（未検証）: 提案テスト群: key と value に lone high、lone low、連続 high、逆順、正しい surrogate pair、補助平面文字、U+0000、エスケープの同値表現を置き、旧 TypeScript の validator・serializer、lossless Protocol、Value API、Runner、Control Plane の受理／明示拒否を各境界で確認する。実 DB を使う検証は別途許可された環境で行い、実際に JSONB に保存できるものと public serializer が表現できるものを区別する。

## Follow-up

- Planned Impact の TypeScript validator と関連 schema、および Runner が固定する protocol revision 37b68809 の該当ソースを読取範囲に追加し、state の lone surrogate を含む旧有効入力と実 consumer の実装を確定する。
- 旧公開 serializer との byte 互換性と、JSONB に保存できない入力の拒否位置・外部エラーを契約として決定する。実 PostgreSQL の挙動確認は対象環境と接続操作の承認後に行う。

# review-dashboard-primitives-consumers-dec02 実行Summary

- Task: review-dashboard-primitives-consumers-dec02
- Worker: slot-3
- Attempt: 18fd2b85-b0d3-4425-861a-f231fac9ecc9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:25:21.578Z

## 実行結果

旧版の実行時 helper 17 個を列挙し、確認できた Rust の読取箇所と比較資料を対応付けた。Rust は DB 行から応答を再構成するため、一対一の関数や同一入力を確認できない項目が残る。旧通過値の新規測定は行っていない。

## 変更Path

- なし

## 検証

- 固定版・比較資料の読取: 以下の旧行番号は 26d9455:src/app/api/projects/dashboard-read/route-serialization-primitives.ts、Rust の D は 81a55d6:crates/awop-control-plane/src/browser_dashboard.rs、DD は同 browser_dashboard_details.rs。比較資料は spec の docs/migrations/rust/2026-11-30-parity/ 以下。試験済みと原典確認を区別する。
- isRecord: 旧5行: 通常または null prototype の非配列 object。Rust waiting_view D:233-237 は JSON object かつ4項目。原典のみ；同一比較には prototype と waiting_info の具体値が必要。
- read: 旧17行: 自身の data property の値のみ、欠落・accessor・例外は undefined。Rust waiting_view D:233-240 は JSON object の get。原典のみ；field、欠落・accessor を含む値が必要。
- invalidOptionalField: 旧28行: projection が null かつ field と指定 alias がいずれも非 null・非 undefined なら invalid。Rust 個別対応未確定；field、alias、projection と生値が必要。
- invalidOptionalProjection: 旧33行: projection が null かつ raw が非 null・非 undefined なら invalid。Rust 個別対応未確定；項目名、projection、raw が必要。
- invalidCreator: 旧37行: 無効 projection の raw が record でも安全な文字列でもなければ invalid。Rust DD:339-346 は creator ID と表示名の整合を検査。原典のみ；creator の形と各値が必要。
- safeString: 旧41行: 空でなく UTF-16 8192単位以下、制御文字なし。Rust text D:99-115 はさらにローカルパス風文字列を拒否。dashboard-task-text-and-states.tsv:3-13 で title の長さ等を比較済み、APIルートと単位表記は旧200・Rust503。
- nullableString: 旧53行: null・undefined は null、それ以外は safeString。Rust TaskRow::build D:145-160 の overview は Option<String> と text。dashboard-task-text-and-states.tsv:14-25 で概要を比較済み、APIルート等に差。
- isValidNullableString: 旧58行: null・undefined または safeString 成功を受理。Rust 個別対応未確定；例として reconnectStatus の具体値と DB 入力が必要。
- safeName: 旧62行: displayName が null・undefined のとき name に fallback し safeString。Rust TaskRow::build D:162-183 は assignee_name 必須、group_name は ID に fallback。原典のみ；displayName、name、対象種別と DB 値が必要。
- requiredBoolean: 旧70行: boolean のみ。Rust TaskRow::build D:165 の assignee_active は DB bool；同一出力項目の対応未確定。比較には対象 field と true・false・非 boolean の入力が必要。
- requiredInteger: 旧74行: 0 以上の JS safe integer。Rust 個別対応未確定；例として queue.position または operation.attemptCount と数値境界の入力が必要。
- requiredArray: 旧80行: 配列のみ。Rust validation_items DD:429-445 は配列に加え object の形も扱うが、DB 入力層が異なる。原典のみ；validationResults の完全な入力が必要。
- validIso: 旧84行: safeString かつ JS Date で有限時刻となる文字列を ISO 化。Rust DB 日時は D:198,224、JSON 日時の例は validation_item DD:416-426 の RFC3339。原典のみ；同じ対象 field と日時文字列が必要。
- nullableIso: 旧92行: null・undefined は null、それ以外 validIso。Rust validation_item DD:416-426 は欠落・null を許容し、それ以外は RFC3339。原典のみ；completedAt の同一文字列が必要。
- readPayload: 旧97行: record に undefined 以外の自身の payload があればその値、それ以外は元値。Rust TaskRow::payload D:202-225 は DB 行から新規構築し、同じ入力層ではない。indirect-assertion-case-execution.tsv:5 は旧関数6回の実行証拠であり新旧同値比較ではない；payload の具体値が必要。
- validProjectId: 旧102行: parseProjectId 成功かつ expected 指定時は一致。Rust read D:297 は identifier を検査；parseProjectId の完全な受理範囲と対応は未確認。projectId と expected の具体値が必要。
- validTaskId: 旧111行: parseTaskId 成功かつ expected 指定時は一致。Rust read D:297 と TaskRow::build D:145-150 は identifier を検査；完全な受理範囲の対応は未確認。taskId と expected の具体値が必要。

## Findings

- 報告（未検証）: dashboard-integration-display.tsv:37-40 は evidence.confirmedAt の日時表現に差を記録しているが、これを validIso または nullableIso の同一入力比較と断定する根拠は確認できなかった。
- 報告（未検証）: source-units.tsv:132 は当該単位の Rust 担当を個別確定できていないと記載する。上記の対応は確認した具体的な呼出箇所に限る。

## Follow-up

- 未確定項目について、旧 serializer への具体的な入力 field・値と Rust 側の対応 DB 値を揃え、別担当の旧通過値測定結果と照合する。
- parseProjectId／parseTaskId の固定 protocol 版の受理範囲と、Rust identifier の対応を許可された資料で確認する。

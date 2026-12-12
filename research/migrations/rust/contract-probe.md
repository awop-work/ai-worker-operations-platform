# P1 通信契約の生成・検証調査

対象は [Protocol 固定版](baseline.json) と [現行の入口一覧](feature-inventory.md)。ここで扱ったのは、固定版で使う制約を取り出した小さい合成入力。製品の Schema、パッケージ設定、テストは変更していない。

## 現行契約と再利用するケース

| 観測する契約 | 固定版の実装／既存ケース | 仕様作業 |
| --- | --- | --- |
| 同一操作の再送、異なる payload の拒否、Digest とエラー順序 | `common/operation-identity.ts`、`tests/operation-identity.test.ts` | P2 |
| JSON の UTF-8 バイト数、公開エラーの code／field と優先順位、世代の一致 | `common/internal-api-contract.ts`、`tests/internal-api-contract.test.ts` | P2 |
| Sequence 0、上限超過、重複、期限・順序 | `common/result-event-delivery.ts`、`tests/result-event-delivery.test.ts` | P2 |
| UTF-16 の文字列長、NUL 区切り、未知 field、正規化しない Worktree 名 | `runner-api/task-worktree-identity.ts`、`tests/task-worktree-identity.test.ts` | P2 |
| 欠落／無効／競合の区別、追加 field、variant | `runner-api/task-contract-schema.ts`、`tests/task-contract-schema.test.ts`、`tests/task-transport.test.ts` | P3 |
| Browser の削除確認 Snapshot と ID の対応、未知 field、公開エラー | `browser-api/project-removal-contract.ts`、`tests/project-removal-contract.test.ts` | P4 |

既存ケースは観測可能な値と公開エラーの根拠として使う。JSON のキー順と数値表現、大文字小文字、時刻精度、欠落と明示的な null が結果を変えるかは、P2〜P4 で契約ごとに採否と期待値を定める。実DBや OS 境界の確認は [互換性台帳](compatibility-matrix.md) の所有作業に残す。

Consumer固定版 `11c5bc6` を Git オブジェクトから一時ディレクトリに展開し、TypeScript 6.0.3 でビルドした。操作の識別と Digest、Result／Event、Worktree、削除確認、内部 API の既存5スイートは44件すべてに成功し、失敗・skip は0件だった。この結果を現行実装の比較基準とする。 [固定版の実行結果](../../../implementation-tasks/summaries/2026-11/22/20261122T231519Z-rust-p1-legacy-verification-slot-1-attempt-01.md)

## 隔離環境での実測

Rust は 1.99.1 の Apple Silicon 環境で typify 0.10.1、jsonschema 0.62.0。TypeScript 側は Node.js 24.22.3、openapi-typescript 7.13.0、Ajv 8.20.0。生成器の peer dependency を満たす TypeScript は 5.9.3、生成した型の利用側チェックは現行と同じ 6.0.3 で実行した。

合成 Schema は `sequence`、文字列 `label`、2候補の `mode` を必須とし、任意の `field` に文字列または null を許す。追加 field を拒否し、`sequence` の最大値を 9007199254740991、`label` の最大長を2とした。同じ構造を OpenAPI 3.1.1 の component から参照した。公開 API に確認用の操作は追加していない。

| 入力・操作 | 観測結果 | 移植で保持する条件 |
| --- | --- | --- |
| 任意 field の欠落／明示的な null | 生成した TS の型は両方を表現でき、両言語の Schema 検証も受理した。typify の型を Rust で往復すると明示的な null は欠落に変わった | 区別が必要な契約の wire 表現を保持する |
| 追加 field、未知の union 値、必須 field 欠落 | 両言語の Schema 検証と Rust の生成型で拒否した | 各公開契約で許容／拒否を確認する |
| 9007199254740991 と 9007199254740992 | 両言語の Schema 検証は上限を受理し、上限超過を拒否。Rust の生成型は両方を受理した | 受信時の Schema 検証を通し、数値境界を生成型の整数型だけに任せない |
| `😀a` と maxLength 2 | Ajv と jsonschema は受理する。現行 JavaScript の length では3 | UTF-16 の長さを使う箇所では意味検証で別に判定する |
| 無効な date-time | jsonschema の Draft 2020-12 既定設定で受理し、format を検査する設定で拒否した | 契約ごとに format の検査有無と、現行実装が要求する精度を定める |
| `{"z":1,"a":2,"10":3,"2":4}` の再シリアライズ | JavaScript は `2,10,z,a` の順、既定の serde_json は `10,2,a,z` の順 | Digest 計算前に生成 DTO を往復させず、JavaScript と同じ順序と数値表現を確認する |

openapi-typescript 7.13.0 を TypeScript 6.0.3 と同じ npm 依存解決内に置くと、生成器が要求する `^5.x` と競合した。生成環境を隔離すると生成でき、出力の型検査は 6.0.3 で成功した。[openapi-typescript](https://openapi-ts.dev/introduction)

Ajv の standalone ESM は `maxLength` 用の実装を `require` する出力となり、Node.js のネイティブ ESM では実行できなかった。CommonJS 出力では8入力を実行し、通常の validator と同じ結果を得た。入力の型変換、既定値補完、追加 field の削除は無効にし、検証前後の入力も比較した。

Web のロックファイルにある Next.js 16.3.4 同梱の Webpack 5.98.0 で、同じ CommonJS 出力をブラウザー向けにバンドルした。最小化を無効にした隔離構成で、Node.js の `require` や `process` を渡さず8入力の結果と入力の非変更を確認した。既存 Web への組み込みと製品ビルドでの確認は P6 に残す。 [Ajv の standalone 生成](https://ajv.js.org/standalone.html)

Rust の構造検証は、外部取得機能を有効にしない構成で実行した。typify では単一文書の `#/$defs/Child` 参照を含む生成物をコンパイルした。2文書の参照は、Ajv と jsonschema の両方で、`$id` に対応する文書をローカル登録した場合に解決した。片方を登録しない場合は validator の作成時にエラーになった。openapi-typescript の出力は同じ入力で `--check` を実行し、再生成差分がないことを確認した。 [typify](https://docs.rs/typify/0.10.1/typify/) [jsonschema](https://docs.rs/jsonschema/0.62.0/jsonschema/)

typify 0.10.1 に文書間の参照 `ids.json#/$defs/OperationId` を直接渡すと、外部参照を扱えず型生成が失敗した。元の2文書からローカル参照だけの生成用入力を作れば、同じ `pattern` を使う型を生成できた。生成コードが参照する `regress` 0.12.0 を依存に明示し、`ready` は受理、`53` は拒否することを確認した。正本は元の文書に置き、Rust 生成用の入力はカタログから再生成する構成が候補になる。

隔離環境の一括手順では、参照の登録を `check`、型と validator の出力を `generate`、型検査・再生成比較・8入力の受理判定の照合を `verify` で実行した。Rust と TypeScript で構造検証の判定が一致し、生成された TypeScript 型と CommonJS validator の再生成差分がないことを確認した。入力・ロックファイル・検証コードは共通開発基盤の調査データに保存した。

Rust 側の同じ入力とロックファイルで、Debian Bookworm・linux/amd64 の Release ビルドをオフラインで実行した。macOS と Linux で8入力の結果が一致した。[ビルド基準](baseline.json)

## 調査時点の判定

P1 で確認する代表パターンのうち、生成・型検査、構造の受理範囲、ローカル参照、生成物の Webpack への取り込みを確認した。現行の公開エラーの優先順位は旧版の既存スイートで確認済み。Rust／TS の新しい検証関数への対応は P2〜P4 で仕様化する。P1 の製品側で使う構成と生成・検証コマンドの確定は保留。全 Schema の適合、公開エラー、保存値の両方向互換は P5 と担当作業の検証に残る。

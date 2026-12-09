# AWOP-10-08-C0 新旧Control Planeのサービスビルド時間

- Worker: Coordinator
- Attempt: 同じMacの隔離コピーで生成物のない状態から順次ビルド
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T03:59:03Z

## 実行結果

| 配布元 | 計測範囲 | 経過時間 |
| --- | --- | ---: |
| 旧TypeScript `c19e46d` | Prisma Clientの生成とNext.js本番サービスのビルド | 75.02秒 |
| Rust `ecd2b5c7` | Control Planeの本番用バイナリの `release` ビルド | 388.83秒 |

依存がそろった状態から、TypeScriptには生成済みPrisma Clientや `.next`、Rustには `target` がない状態で1回ずつ直列に実行した。どちらも終了コード0で、旧版のBUILD_IDとルートmanifest、Rustのarm64サービスバイナリを確認した。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 旧版は `npm run db:generate` と `npm run build:web:compiled`。Node 24.22.3、Next.js 16.3.4。利用可能なロックパッケージ388件のバージョンが一致し、Protocolは固定された `529b060` を使用した。
- Rustは1.99.1で `cargo +stable build --release --locked --offline --bin awop-control-plane`。固定Protocol `c0fc610` をローカルキャッシュから解決した。

## Findings

- コンパイルの並列度はNext.jsがページ生成で7 workerを選び、Cargoは2 jobに制限した。Next.jsの生成ファイル追跡ルートは親ディレクトリのロックファイルを検出した。試行は1回ずつで、OSのファイルキャッシュは初期化していない。
- 依存の取得、補助CLIのビルド、CIの前後の検査、実行機の待機は計測に含まない。この時間は同じMacのサービスビルドの参考値として記録する。実CI全体の同条件比較には未到達。 [CI工程の照合](../../../2026-12/08/20261208T034402Z-review-g1-ci-build-parity-slot-1-attempt-01.md)

## Follow-up

- 実CIの比較では、実行機、依存と成果物のキャッシュ、対象となる検査、並列度と計測範囲を揃える。

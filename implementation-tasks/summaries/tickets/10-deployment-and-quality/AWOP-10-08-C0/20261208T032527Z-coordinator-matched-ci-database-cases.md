# AWOP-10-08-C0 CI共通DB検査の実行時間

- Worker: `coordinator`
- Attempt: Rust移植前後の共通2条件を同じ局所環境で比較
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T03:25:27Z

## 実行結果

登録解除の途中失敗で関連行を巻き戻すことと、接続が登録解除と競合しても有効なセッションを残さないことを、旧TypeScript `7712161` とRust `ecd2b5c7` のCI検査で確認した。同じMac、同じPostgreSQL 16.15の専用DB、ビルド済みの状態で2ケースを直列に実行した。ウォームアップ各1回を除く3回の組の時間を記録した。

| Control Plane | 2ケースの実行時間（3回） | 中央値 |
| --- | --- | ---: |
| TypeScript `7712161` | 855.98 ms、983.53 ms、704.29 ms | 855.98 ms |
| Rust `ecd2b5c7` | 701.25 ms、715.00 ms、654.38 ms | 701.25 ms |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- 製品コードとCI定義は変更なし。計測補助、固定ソースのコピーと計測結果は共通基盤に保存した。

## 検証

- 旧側は `tests/integration/runner-registration-removal.test.ts`、Rust側は `crates/awop-control-plane/tests/runner_session_http.rs` の対応する2ケースを使った。今回の試験用DBへの接続制限だけを固定コピー内で合わせ、両版とも既存のアサーションを実行した。
- 旧側はNode.js 24.22.3とロックのProtocol `529b060`、Rustは1.99.1とロックのProtocol `c0fc610`。旧側をコンパイルし、既存の別名import変換を実行した。Rustはテストバイナリをビルド後に実行した。準備は計測外。2ケースのプロセス起動、合成fixture、片付けを含む実行時間を計測した。
- ウォームアップを含む全8回で各2件が通った。失敗・skipは0。測定の前後で合成User、RunnerとSessionの件数が一致し、今回の専用DBとロールを削除した。GitHub Actionsと共有Stagingは変更していない。
- 初回の旧TS側は、別の用途のAJV 6を参照して開始前に停止した。固定Protocolが指定する既存のAJV 8.20.0を隔離コピーで使い、両版の計測を1回実施した。
- 先行Queue測定はその時点のローカルProtocolパッケージを使用した。今回、旧受領ハンドラー4ファイルが直接参照する値10件を固定 `529b060` と照合し、関数定義と定数表現の一致を確認した。Queueの測定は再実行していない。

## Findings

- 旧版はサービスの直接呼び出しとPrismaの障害注入、RustはHTTPルートとDB制約の障害注入を使う。共通の受入条件を検査する時間として採用する。CIの全ジョブ、依存取得、ビルド、DB準備、実行機の待機時間は今回の数値に含めない。[固定CIの照合](../../../2026-12/08/20261208T030819Z-review-g1-ci-paired-benchmark-slot-1-attempt-01.md)

## Follow-up

- CI全体の所要時間が必要な場合は、検査範囲を合わせ、実行機と初期キャッシュを揃えた実行の記録を作る。既存ジョブの時間はそれぞれの検査範囲と合わせて保持する。

# review-g1-ci-paired-benchmark 実行Summary

- Task: review-g1-ci-paired-benchmark
- Worker: slot-1
- Attempt: 3feafea7-54f1-4480-a232-bf61030acace
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T03:08:19.965Z

## 実行結果

Runner登録解除時の接続競合とロールバックは、新旧CIに含まれる共通受入条件として比較候補を特定した。ただし試験の入口と付随処理が異なり、固定コミット間で試験単位の完全な同等性は確認できない。CI全体の所要時間も比較できない。

## 変更Path

- なし

## 検証

- 固定コミットの .github/workflows/ci.yml、package.json、対象試験を git show で読み取り: c19e46d、7712161、ecd2b5c7、90c0bd4の定義と対象試験を静的に確認。テスト再実行、DB起動、外部接続、ファイル変更は行っていない。
- spec の docs/migrations/rust/compatibility-matrix.md と G1性能比較記録を読み取り: 既存CI記録では実行機・キャッシュ・試験範囲が揃わず、CI時間の比較が残っていることを確認。

## Findings

- 報告（未検証）: 観測事実: c19e46d の .github/workflows/ci.yml の check は RUN_DATABASE_INTEGRATION=0 で npm run check を実行する。package.json では準備、アーキテクチャ検査、lint、型検査、通常テスト、Webビルドを含む。一方 7712161、ecd2b5c7、90c0bd4 の check は rust_contract の成功確認であり、同名ジョブの時間は比較できない。
- 報告（未検証）: 観測事実: 4コミットともPRの critical_database_gates は旧TSの tests/integration/runner-registration-removal.test.ts を選択する。7712161 は旧TSも残すRust移植版であり、同じコミットの旧TS検査とRust検査を区別する必要がある。
- 報告（未検証）: 比較候補: c19e46d または 7712161 の tests/integration/runner-registration-removal.test.ts の「Mid-transaction failure rolls back Runner, credentials, sessions and bindings」と、7712161、ecd2b5c7 または 90c0bd4 の crates/awop-control-plane/tests/runner_session_http.rs の unregister_mid_transaction_failure_rolls_back_all_edges は、解除途中の書込み失敗後に関連状態が巻き戻る共通条件を検証する。前者はPrismaの失敗注入と直接呼出し、後者はDB制約による失敗注入とHTTP経由なので、各試験の所要時間差を同一処理の純粋な速度差とは解釈できない。
- 報告（未検証）: 比較候補: 同じTSファイルの「Session connection racing with deletion cannot leave a usable session」とRustの session_connect_racing_unregister_leaves_no_usable_session は、解除と接続の競合後に有効なセッションを残さない共通条件を検証する。TSはサービス直接呼出し、RustはHTTP経由であり、競合のスケジュールや追加アサーションも同一とは限らない。両候補は共通条件の検証時間として限定比較できるが、スイート全体が同等という証拠ではない。
- 報告（未検証）: 観測事実: ecd2b5c7 と 90c0bd4 の rust_contract には固定Runnerの取得・ビルドと合成初期解析があり、c19e46d の同ジョブとは構成が異なる。90c0bd4 は ecd2b5c7 に復元拒否試験を追加する。実DBジョブには多数の別条件が含まれるため、ジョブ全体を上記のTS試験との対応物とみなせない。根拠は .github/workflows/ci.yml と spec の docs/migrations/rust/compatibility-matrix.md。
- 報告（未検証）: 提案: 将来の有界比較では、同一の隔離実行機・PostgreSQL 16・同一リソース制限を使い、旧TSは c19e46d、Rustは ecd2b5c7 に固定する。依存取得と各版のビルド、専用DBの初期化は計測外で完了し、両版ともビルド済み・依存解決済みの同等のウォーム状態にする。DBは各版に独立した同じ初期状態を用意し、接続情報は安全に供給する。計測順、OS、実行機、ツール版、ロックファイル、DB初期状態、キャッシュ方針を記録する。
- 報告（未検証）: 提案: 各版で上記の競合とロールバックに対象を限定し、既存のNode test runnerと Cargo test を再利用して各1回直列に計測する。TSでは RUN_DATABASE_INTEGRATION=1 と専用 TEST_DATABASE_URL を指定し、package.json の test:demo:acceptance:compiled と同じ node --import ./node_modules/jiti/lib/jiti-register.mjs --test の形式でコンパイル済み対象ファイルを実行し、テスト名で対象を選ぶ。Rustでは既存CIの cargo test --workspace --locked --offline --test runner_session_http に対象名と -- --ignored --test-threads=1 を付け、CIと同じ資格情報・移行済み隔離DBを用意する。選択件数、成功・skip・失敗、終了コードと経過時間を記録し、両対象が実行・成功した場合のみ共通受入条件の限定比較として報告する。
- 報告（未検証）: 未解決: TSの既存CIはファイル単位、Rustの既存CIも runner_session_http バイナリ単位で実行するため、名前フィルタを用いた比較は既存ジョブ全体の再現ではない。比較対象ごとの正確な実行コマンド、DB fixture初期化と選択件数は実行前に確認が必要。1回ずつの測定ではばらつきや順序効果も評価できない。
- 報告（未検証）: 未解決: 現在は読み取り専用で、実行・DB起動・ファイル書込み・GitHub接続の許可がない。CI全体の比較には、同じ実行機とキャッシュの証拠、依存取得・ビルド・DB準備を含めた計測境界、および全受入条件の対応付けが不足する。既存記録のCI時間差を言語間の速度差として採用できない。

## Follow-up

- 比較を実施する場合は、隔離実行機での対象テスト実行、専用DBの作成・初期化、必要な一時ファイル作成について、対象と影響範囲を確認した上で許可を得る。
- CI全体の比較が必要な場合は、全検査の受入条件対応表と、固定コミットごとの実行機・依存・キャッシュ・計測境界の証拠を用意する。

# migration-source-verdict-019 実行Summary

- Task: migration-source-verdict-019
- Worker: slot-3
- Attempt: 8d558e0a-2979-4bd5-a87b-5576da1e216c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:50:09.741Z

## 実行結果

固定版の旧13ファイルは配布版にも変更されず残存する。一方、配布Rustの対応関数と呼出元を機能単位で十分に追跡できなかったため、Rustへの移植判定は保留する。

## 変更Path

- なし

## 検証

- git diff --stat 26d9455 81a55d6 -- scripts/demo/create-demo-project.ts scripts/load scripts/quality package.json: 対象13ファイルに差分なし。package.jsonには差分あり。
- git grep -n -i -E 'demo|synthetic|staging.*(load|measure)|health.*(measure|latency)|architecture.boundar|file.size|typescript.class|alias.*rewrite|compiled.test' 81a55d6 -- crates: 語による探索では13ファイルの責務全体に対応するRust実装を特定できず。異なる名称の実装がない証拠にはならない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:control-plane/scripts/demo/create-demo-project.ts:19 | 配布:scripts/demo/create-demo-project.ts:19、package.json:31、cratesのdemo関連語を探索 | ローカルの指定DBと所有者・復元世代を確認してDemo Projectを作成し、finallyで切断する。配布版の同一TypeScriptと明示CLIは残るが、Rustでの作成・監査・失敗時の同等性と呼出元の確認が必要。
- 報告（未検証）: 2 | 保留 | 旧:control-plane/scripts/load/health-api-measurement.ts:46 | 配布:scripts/load/health-api-measurement.ts:46、scripts/load/run-synthetic-load.ts:168、cratesのhealth測定関連語を探索 | loopback対象検証と固定Staging URLへの要求、時間・応答サイズ制限、成功失敗・遅延集計を行う。配布版の測定CLIから同じTypeScriptが呼ばれるが、Rust側の相当測定と呼出元は未確認。
- 報告（未検証）: 3 | 保留 | 旧:control-plane/scripts/load/run-staging-database-measurement.ts:3 | 配布:scripts/load/run-staging-database-measurement.ts:3、scripts/load/README.md:450、cratesのStaging測定関連語を探索 | DB測定を起動し、成功時にJSON、失敗時に一般化したエラーと終了コード1を返す明示的な測定用入口。配布版に同一入口は残るが、Rust側の入口と失敗時動作の証拠が必要。
- 報告（未検証）: 4 | 保留 | 旧:control-plane/scripts/load/run-synthetic-load.ts:53 | 配布:scripts/load/run-synthetic-load.ts:158、scripts/load/README.md:388、cratesのsynthetic測定関連語を探索 | ローカルプロファイルと任意のhealth測定引数を検証し、合成負荷とHTTP測定のJSONを出力する独立CLI。入力不正は終了コード2、実行失敗は1。配布版の同一CLIは残るが、Rust側の各分岐と呼出元は未確認。
- 報告（未検証）: 5 | 保留 | 旧:control-plane/scripts/load/staging-database-measurement-process.ts:307 | 配布:scripts/load/staging-database-measurement-process.ts:322、scripts/load/staging-database-measurement.ts:178、cratesのStaging測定関連語を探索 | 子プロセスの証拠行を長さ・内容・重複について検証し、停止時にTERM後KILL、異常終了を失敗とする。配布版の同一測定処理から呼ばれるが、Rust側の子プロセス制御と証拠検証の対応は未確認。
- 報告（未検証）: 6 | 保留 | 旧:control-plane/scripts/load/staging-database-measurement.ts:156 | 配布:scripts/load/staging-database-measurement.ts:156、scripts/load/run-staging-database-measurement.ts:5、cratesのStaging測定関連語を探索 | 所有スキーマを確保し試験子プロセスを順次実行、失敗・停止時もfinallyでDROPと残存確認を試み、清掃未確認を失敗として報告する。配布版に同一処理は残るが、Rust側の予約・停止・清掃失敗分岐の確認が必要。
- 報告（未検証）: 7 | 保留 | 旧:control-plane/scripts/load/synthetic-load-data.ts:235 | 配布:scripts/load/synthetic-load-data.ts:235、scripts/load/synthetic-load.ts:496、cratesのsynthetic関連語を探索 | LOCAL_SYNTHETICプロファイルを検証し、ユーザー、Project、Runner、Task、Map、Artifactの合成データを生成する測定用ライブラリ。配布版の同一呼出は残るが、Rust側の生成データと検証分岐の対応は未確認。
- 報告（未検証）: 8 | 保留 | 旧:control-plane/scripts/load/synthetic-load.ts:168 | 配布:scripts/load/synthetic-load.ts:168、scripts/load/run-synthetic-load.ts:167、cratesのsynthetic関連語を探索 | 合成データをAdmissionとSafety Queueへ投入し、拒否、待ち時間、資源使用などを集計する独立測定。配布版は同一TypeScriptをCLIから呼ぶが、Rust側の測定実行と各指標の対応は未確認。
- 報告（未検証）: 9 | 保留 | 旧:control-plane/scripts/quality/check-architecture-boundaries.ts:492 | 配布:scripts/quality/check-architecture-boundaries.ts:492、package.json:46、cratesのarchitecture関連語を探索 | TypeScriptのimport境界、package isolation、未使用のtype-only seamを検査し違反時に失敗する開発時チェック。配布版のnpm checkに残るが、Rust側の同等規則と実行入口は未確認。
- 報告（未検証）: 10 | 保留 | 旧:control-plane/scripts/quality/check-file-sizes.ts:65 | 配布:scripts/quality/check-file-sizes.ts:65、package.json:48、cratesのfile size関連語を探索 | Git管理ファイルを走査し128 KiB超を警告、512 KiB超または読取エラーを失敗とする開発時チェック。配布版のnpm checkに残るが、Rust側の閾値・除外・エラー分岐の確認が必要。
- 報告（未検証）: 11 | 保留 | 旧:control-plane/scripts/quality/check-no-typescript-classes.ts:52 | 配布:scripts/quality/check-no-typescript-classes.ts:52、package.json:50、cratesのTypeScript class関連語を探索 | Git管理のTypeScriptをAST走査しclass宣言・式を検出、検出または走査エラーで失敗する開発時チェック。配布版のnpm checkに残るが、Rust側で同じ対象を検査する入口の有無は未確認。
- 報告（未検証）: 12 | 保留 | 旧:control-plane/scripts/quality/rewrite-import-aliases.ts:50 | 配布:scripts/quality/rewrite-import-aliases.ts:50、package.json:16、cratesのalias rewrite関連語を探索 | 出力済みJavaScriptのaliasを既存出力先への相対importに書換え、範囲外・未解決を失敗とする。配布版のTypeScript buildに接続されているが、Rust側で必要な対応または不要とする根拠は未確認。複数ファイル処理中の失敗では先行書換えが残り得る。
- 報告（未検証）: 13 | 保留 | 旧:control-plane/scripts/quality/run-compiled-tests.ts:77 | 配布:scripts/quality/run-compiled-tests.ts:77、package.json:44、cratesのcompiled test関連語を探索 | コンパイル済みテストを探索し、必要に応じDB Gateを除外してNode testを起動する。探索失敗・対象なし・起動失敗は終了コード1。配布版のnpm testに接続されるが、Rust側のテスト選択と必須DB Gateの実行条件は未確認。

## Follow-up

- 配布Rustの実行入口から各機能の実装と呼出元を追跡し、特に測定時の停止・DB清掃、品質ゲートの対象と失敗分岐を照合する。TypeScriptの残存だけではRustへの移植完了を証明できない。

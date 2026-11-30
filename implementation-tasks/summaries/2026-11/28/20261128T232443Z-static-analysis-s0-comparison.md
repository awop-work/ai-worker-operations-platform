# 多言語静的解析に引き継ぐ4つの比較入力

- Worker: Coordinator
- Attempt: 手動検証
- Outcome: completed（G2前の比較資料の準備）
- Execution Repository: spec、runner
- Updated At: 2026-11-28T23:24:43Z

## 実行結果

Rust版Runner 0.2.0のローカル参照 `f25d5bc32fd83dde3bb13ed544780883924e7ff4` を使い、4つの合成GitツリーからV1のCode Graphと初期解析Draftを生成した。各Draftを送信用JSONに変換し、読み戻した値をRust版Runnerの既存検証器に通した。比較用の入力と期待結果は、検証時の作業ツリーにある `docs/dev/static-analysis/fixtures/code-graph-v1-comparison.json` に記録した。

| 入力ID | 比較する挙動 | 実測したV1の結果 |
|---|---|---|
| `ts-js` | JSが別名で取り込んだTSの関数を呼ぶ。TSの宣言前に補助平面の文字を置く | 解析2ファイル、IMPORTS 1件、CALLS 1件、未解決0件。呼出先は `symbol:src/lib.ts#helper:9`。宣言の開始はUTF-16で9、UTF-8で11バイト |
| `zero` | TSの関数を宣言するだけで、importも呼び出しもない | 解析1ファイル、関数1件、Edge 0件、未解決0件 |
| `unresolved` | 同じ関数に対して `known()` と `known?.()` を1回ずつ記述 | V1では直接呼び出しだけがCALLS 1件。オプショナル呼び出しは未解決1件 |
| `generic` | MarkdownとPythonだけを追跡する | TS／JSの解析対象0ファイル。Generic Draftにはディレクトリ2件、ファイル2件とCONTAINS 2件が残る |

## 既存テストとの対応

Runnerの `tests/unit/initial-analysis/static-code-graph.test.ts` は、別名・型専用import、動的呼び出し、オプショナル呼び出し、件数上限、静的アセット参照を検査する。今回の入力はそのうち別名とオプショナル呼び出しを再利用し、追加でJSからTSへの参照、文字コードによる位置の差、依存ゼロ、非TSリポジトリのDraftを固定した。Gitツリーの読み取り範囲は `analysis::git_snapshot::tests::immutable_tree_and_result_scope` も検査する。

## 検証

- 依存はRunnerのCargo.lockに記録されたProtocol `529b0604741e1a0a2aecc2216fad9d601eb772d6`、TypeScript 6.0.3、Node.js 24.22.3。固定したRunnerソースからTSブリッジと既存のTSテストをコンパイルした。対象テスト5件が成功した。
- 固定ソースの一時コピーで `cargo test --offline --locked -p awop-runner --lib analysis::git_snapshot::tests::immutable_tree_and_result_scope -- --exact` が1件成功した。
- 4入力は隔離したGitリポジトリに格納し、それぞれの固定Commitから `git_snapshot::snapshot`、`legacy_typescript::analyze`、`Snapshot::result`、`draft::from_snapshot`、`draft::legacy_json`、`draft::validate_saved` を通した。一時検証の初回はGenericノードをディレクトリ優先順と仮定して1件失敗。ノードの所属を照合するよう比較を直し、4件とも成功した。
- 以下の再照合手順でも4件すべてのV1グラフが期待値と一致した。今回確認した範囲はRunner内の生成・変換・読み戻しまで。Control PlaneのHTTP受信、DB保存とWeb表示は検証範囲外。

### Code Graphを再照合する手順

Runnerの上記コミットの作業コピーと固定のNode依存を用意する。作業コピーのルートで `node node_modules/typescript/bin/tsc -p analyzers/typescript/tsconfig.json --outDir .s0-dist` を実行する。`S0_BRIDGE` に出力先の `analyzers/typescript/bridge.js`、`S0_CASES` に比較用JSONのパスを指定し、BashまたはZshで次を実行する。各入力について `true` が1回ずつ返る。GenericノードとCONTAINSの期待値はJSONの `genericNodes` と `genericEdges` に記録した。

```sh
set -eu
set -o pipefail
for case_id in ts-js zero unresolved generic; do
  jq -c --arg id "$case_id" '
    .cases[] | select(.id == $id) | .files | to_entries |
    {availableFiles: map(.key), sources: map(select(.key | test("\\.(ts|js)$")) | [.key, .value])}
  ' "$S0_CASES" |
    node "$S0_BRIDGE" |
    jq -e --slurpfile cases "$S0_CASES" --arg id "$case_id" '
      .result == ($cases[0].cases[] | select(.id == $id) | .expected.codeGraph)
    '
done
```

## 引継ぎ

V2では、TSの解析が完走して依存が0件だったケースと、TS／JSの対象ファイルがなくGenericがファイル構成を返したケースを別々に照合する。非TSケースのV1に現れる `unresolvedCalls: 0` は、Pythonの依存関係を調査した結果を表さない。Python解析を追加した後も、Genericのファイル構成と解析器ごとの対象範囲は独立に確認する。S0の正式受入ではG2で確定した配布物を使って4ケースを再照合する。

## 変更Path

- `docs/dev/static-analysis/fixtures/code-graph-v1-comparison.json`
- `implementation-tasks/summaries/2026-11/28/20261128T232443Z-static-analysis-s0-comparison.md`

# test-case-audit2-runner-initial-analysis-in-use 実行Summary

- Task: test-case-audit2-runner-initial-analysis-in-use
- Worker: slot-1
- Attempt: dd4849ca-b1f0-4bbb-8b9d-9a30c4ba4a89
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:36:46.994Z

## 実行結果

指定された25宣言を固定コミット上で照合した。23件を残し、製品経路に対する独立した検証効果が確認できない2件を削除可と判断した。旧解析由来のテストも、現在のRunnerが同じDraft変換・送信経路を使用するものは、その現行経路を根拠に判断した。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは8b19f239580201c5b686fb65d7850c9439cbde6f。作業ツリーに表示された差分なし。
- read-only source and requirements inspection: テストは実行していない。隔離環境の準備や既存DB・実Appの操作を伴わず、指定範囲を読み取って判定した。
- CASE|tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts|101|残す|Analyzer結果の予期しないフィールドや範囲外パスを受け入れると、秘密情報やRepository外の参照がDraftへ混入し得る。|src/initial-analysis/runner.ts:749,776; src/analysis/analysis-draft-parser.ts:526,792; requirements/08-maps.md:219: 現行RunnerのAnalyzer結果を検証する境界を確認。
- CASE|tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts|115|残す|Git treeと提案の欠落、重複、属性不一致を受け入れると、初期Draftが対象Commitの構成を誤表現する。|src/analysis/analysis-draft-parser.ts:450,480; src/initial-analysis/generic-git-analyzer.ts:180; requirements/08-maps.md:207,219: 実Gitの正常系を通すIntegration 50行は不正なAnalyzer結果の各拒否を代替しない。
- CASE|tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts|158|残す|symlinkやsubmoduleの種別不一致、存在しないパス、重複を受け入れると、利用者に誤った解析範囲・未対応形式が伝わる。|src/analysis/analysis-draft-parser.ts:501; src/initial-analysis/generic-git-analyzer.ts:231; requirements/08-maps.md:205,213: 現行Generic Analyzerがsymlinkとsubmoduleを生成する。
- CASE|tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts|191|残す|Draft送信時のSession不一致や送信失敗で誤送信または内部エラー詳細の露出が起き得る。|src/initial-analysis/runner.ts:807; src/analysis/analysis-draft-message.ts:125,261: 現行Runnerの送信境界を直接確認。
- CASE|tests/unit/awop-08-04-local-runner-unreadable-file-node.test.ts|212|残す|Analyzerが読めないFileを未確認として返す場合、File・親Edgeまたは未確認理由が欠けると、解析の限界と存在する構成を利用者が区別できない。|src/initial-analysis/runner.ts:663,749,776; src/analysis/analysis-draft-parser.ts:514,792; requirements/08-maps.md:205,213: 旧CP解析の存在自体は根拠にしない。現行Generic AnalyzerはunconfirmedItemsを空にし、ソース読取失敗は解析失敗となる（src/initial-analysis/generic-git-analyzer.ts:195,237）。一方、Runnerは別Analyzerの結果を受ける境界を持ち、要件は未確認事項の記録を求めるため、その変換契約として残す。現行Genericがこの未確認項目を生成するという証拠はない。
- CASE|tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts|16|残す|現在のSessionで初期解析をclaimしてdispatchできなければ、予約済み解析がRunnerで開始されない。|src/runtime/initial-analysis-production-loop.ts:51; requirements/09-interface-and-artifacts.md:87: claimに渡すSessionとdispatchの接続を確認。
- CASE|tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts|54|残す|claim待ちの間にSession・世代・Runnerが変わるか停止した場合、古いclaimを実行すると無効な委譲を処理し得る。|src/runtime/initial-analysis-production-loop.ts:62; requirements/09-interface-and-artifacts.md:87: 正常dispatchを検証する16行とは異なる非同期競合。
- CASE|tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts|101|残す|進捗の再送時にidentityが変わる、認証経路を外す、古いSessionを送ると進捗の重複・誤帰属や表示不整合を招く。|src/transport/task-transport-http.ts:1055,1309; requirements/09-interface-and-artifacts.md:97: 503後の同一body再送、認証、Session拒否を確認。
- CASE|tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts|136|残す|Credential取得待ち中にSessionを閉じるか要求を中断しても送信すると、停止後の古い進捗が届き得る。|src/transport/task-transport-http.ts:1065,1070; tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:145: 101行の送信前後のSession検証とは異なる取得待ち中の競合。
- CASE|tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts|170|残す|異なるRunnerのSessionでBinding sourceへ到達すると、別Runner向けのローカルRepository解決を試み得る。|src/initial-analysis/runner.ts:320; tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:170: Binding source呼出し前の拒否を確認。
- CASE|tests/unit/initial-analysis/repository-binding.test.ts|31|削除可|null storeは構成時の不正入力で、現行組み込み経路はBinding storeを組み立てて渡す。これ単独の削除により正常なRepository解決や外部入力に対する検証が失われる根拠は確認できない。|src/initial-analysis/repository-binding.ts:140; src/runtime/remote-cancel-production-host.ts:1229; tests/unit/initial-analysis/repository-binding.test.ts:77: 代替テスト追加は不要と判断。77行は有効なstoreを使う実際の登録・解決経路を確認するが、null拒否そのものを代替するものではない。
- CASE|tests/unit/initial-analysis/repository-binding.test.ts|77|残す|検証済みローカルRootの登録・再起動後解決・解除が壊れると、解析先を解決できない、または解除済みBindingを使い続け得る。|src/initial-analysis/repository-binding.ts:86,140,189; tests/unit/initial-analysis/repository-binding.test.ts:93,152,160: Bindingのライフサイクルを確認。
- CASE|tests/unit/initial-analysis/repository-binding.test.ts|177|残す|同じ条件の登録が複数あるときServer指定Binding IDを無視すると、別のローカルRootを解析し得る。|src/initial-analysis/repository-binding.ts:160; tests/unit/initial-analysis/repository-binding.test.ts:177,221: 正常な単一登録を使う77行では曖昧な登録を区別できない。
- CASE|tests/unit/initial-analysis/repository-binding.test.ts|251|残す|既存Binding IDに別Remoteを登録できると、元の登録が置換され、意図しないRepositoryを解決し得る。|src/initial-analysis/repository-binding.ts:98,119; tests/unit/initial-analysis/repository-binding.test.ts:267,279: 拒否後も元登録が残ることを確認。
- CASE|tests/unit/initial-analysis/repository-binding.test.ts|302|残す|異なるProjectのBindingを保存すると、Project境界を越えるRepository解決につながり得る。|src/initial-analysis/repository-binding.ts:98,106,119; tests/unit/initial-analysis/repository-binding.test.ts:310,321; requirements/02-project-access.md:46: 拒否と永続状態を作らないことを確認。
- CASE|tests/unit/initial-analysis/repository-binding.test.ts|329|残す|拒否済みBindingで登録を進める、または安全な診断を返せないと、未許可Rootの保存や呼出し側での拒否理由の誤処理につながる。|src/initial-analysis/repository-binding.ts:86,98,106; tests/unit/initial-analysis/repository-binding.test.ts:329: 302行の異なるProjectの例とは拒否条件と戻り値APIが異なる。
- CASE|tests/unit/initial-analysis/static-code-graph.test.ts|6|残す|alias・外部import・型専用importを誤解決すると、Code Graphの依存や呼出しが欠落または誤分類される。|src/initial-analysis/static-code-graph.ts:75,100,116; src/initial-analysis/generic-git-analyzer.ts:205; requirements/08-maps.md:72: 実Git Integration 50行は単純なimport・callを確認するが、aliasと型専用の区別は代替しない。
- CASE|tests/unit/initial-analysis/static-code-graph.test.ts|20|残す|動的呼出し、shadowing、未解決importを既知の依存として扱う、または構文エラーを成功扱いすると、誤った関係を確定可能なDraftへ載せ得る。|src/initial-analysis/static-code-graph.ts:20,116,136; requirements/12-acceptance-scenarios.md:109: Integration 368行は構文失敗の伝播を確認するが、shadowing等の未解決数を代替しない。
- CASE|tests/unit/initial-analysis/static-code-graph.test.ts|29|残す|optional callを確定したCALLSとして扱うと、条件付きの呼出しを確実な依存として表示し得る。|src/initial-analysis/static-code-graph.ts:136; tests/unit/initial-analysis/static-code-graph.test.ts:29: 20行の動的・shadowed呼出しとは構文と分岐が異なる。
- CASE|tests/unit/initial-analysis/static-code-graph.test.ts|36|残す|大量の未解決呼出しを上限なしに処理または成功扱いすると、資源消費や不完全なGraphの提出につながる。|src/initial-analysis/static-code-graph.ts:110,142; tests/unit/initial-analysis/static-code-graph.test.ts:36: 境界到達後の明示的失敗を確認。
- CASE|tests/unit/initial-analysis/static-code-graph.test.ts|42|残す|静的assetのimportで対象範囲外や.envを解決すると秘密領域がGraphに入り、逆に既存assetを落とすと依存が欠落する。|src/initial-analysis/static-code-graph.ts:27,34; src/initial-analysis/generic-git-analyzer.ts:162,205; requirements/08-maps.md:219: Integration 50行のJSON正常系に対し、範囲外・除外対象・未解決assetの拒否を補う。
- CASE|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts|50|残す|実GitのCommit treeと作業中の未Commit内容を混同する、.envやソース本文を送る、Graphを欠落させると、誤ったまたは秘密を含むDraftになる。|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts:106,112,120; src/initial-analysis/generic-git-analyzer.ts:155,193; requirements/08-maps.md:219,221: 実GitとDraft変換の接続を確認。
- CASE|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts|130|残す|インストール済み構成でtask-less command、Binding ID、進捗、結果送信が接続されないと、予約済み初期解析が完了せず画面に正しい進捗が出ない。|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts:170,293,305,315; src/initial-analysis/runner.ts:776,807; requirements/09-interface-and-artifacts.md:87,97: 個別unitとは異なり組み立てたRunner経路を通す。
- CASE|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts|329|削除可|同期Git readerを注入した多数のdirectory読取中のyieldを検証するが、組み込み製品経路の既定Git readerは非同期execFileであり、その同期注入経路の使用は確認できない。|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts:329,336; src/initial-analysis/generic-git-analyzer.ts:42,165,246; src/initial-analysis/runner.ts:663: 代替テスト追加は不要と判断。Graph処理中のイベントループ進行は368行が別途実Gitで確認するが、同期readerでのdirectory読取を代替するものではない。同期readerを製品構成で使う根拠が追加されれば再判定が必要。
- CASE|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts|368|残す|大きな実GitソースのGraph解析がイベントループを塞ぐと進捗や中断の処理が遅れ、構文失敗を成功扱いすると不正なDraftを提出し得る。|tests/integration/awop-09-19-c26-initial-analysis-git.test.ts:390,435,447; src/initial-analysis/generic-git-analyzer.ts:193,205; src/initial-analysis/static-code-graph-worker.ts:26: 実Git blob、workerの成功・失敗、イベントループ進行を確認。

## Findings

- 報告（未検証）: 旧CP解析からの移行履歴だけを残す理由にはしていない。Draft変換と送信は現行Runnerから呼び出されるため、101、115、158、191は現行経路に基づく。
- 報告（未検証）: 212行の未確認Fileは現行Generic Analyzerの実際の失敗動作を証明しない。別Analyzerを受けるRunner境界と未確認事項の記録要件を根拠として残す。
- 報告（未検証）: Integrationはpackage.json:23の収集対象であり、.github/workflows/ci.yml:78,87で実行される。今回実行したという意味ではない。

## Follow-up

- なし

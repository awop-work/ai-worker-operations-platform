# runner-git-native-error-review-20261102 実行Summary

- Task: runner-git-native-error-review-20261102
- Worker: slot-2
- Attempt: 8fb8a380-5b5f-4eee-9bf1-29b50ef43702
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T02:22:25.641Z

## 実行結果

InitialAnalysisGitErrorは、実際の利用者が必要とする不一致の分類を、解析器の型付き結果として返すことで除去できる。その他の失敗は組み込みErrorを投げ、RunnerでANALYSIS_FAILEDへ安全に集約する。

## 変更Path

- なし

## 検証

- 指定範囲のソース、関連テスト、requirementsを読み取り専用で調査: 完了。契約に従い、Git操作、テスト実行、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観察: src/initial-analysis/generic-git-analyzer.ts:28–43のfactoryとguardは5種類のコードを持つ。実消費箇所は同ファイルのrunGit内の再送出と、src/initial-analysis/runner.ts:754–758のBASE_COMMIT_MISMATCH判定だけである。runner.ts:46のfactory importは使用されていない。
- 報告（未検証）: 観察: generic-git-analyzer.ts:162–175は要求SHAのコミット解決結果が有効なSHAで、かつ要求と異なる場合にのみ不一致を生成する。コマンド失敗、非文字列、無効なSHA・tree、入力不正、Code Graph制限・解析失敗は別の内部コードとなるが、RunnerはそれらをすべてSAFE_STOPPED / ANALYSIS_FAILEDへ写像する。runGitは注入コマンドが投げた既存のタグ付きエラーをそのまま通すため、注入元が不一致分類に影響できる。
- 報告（未検証）: 観察: runner.ts:466–482には、解析器とは独立したRepository BindingのbaseCommitSha不一致判定があり、こちらもBASE_COMMIT_MISMATCHへ写像される。runner.ts:780–791のDraftのコミット不一致はANALYSIS_FAILEDである。どちらも維持する必要がある。
- 報告（未検証）: 観察: runner.ts:673–682、713–753、908–933はSession ID、restore generation、Runner IDを検査し、古いSessionでDraftや結果を送信しない。解析成功後のローテーションはRESULT_UNCERTAINとして記録される一方、解析中に例外が発生した場合のcatchはSessionを再確認せず、既存の分類を記録する。送信前の検査は引き続き適用される。tests/unit/initial-analysis/runner.test.ts:331–355、530–579が古いSessionの拒否と成功時のローテーションを検証するが、例外時のローテーションは示していない。
- 報告（未検証）: 観察: tests/unit/initial-analysis/runner.test.ts:642–653は例外本文を進捗へ漏らさずANALYSIS_FAILEDにすることを検証する。tests/integration/awop-09-19-c26-initial-analysis-git.test.ts:50–124は固定コミットの解析、.env除外、Draftへのソース本文・ローカルパス非掲載を確認する。requirements/08-maps.md:74、142およびrequirements/09-interface-and-artifacts.md:97、103は固定コミット、Draft境界、明示失敗と不確定な進捗の区別を要求する。指定範囲の検索ではGit不一致と注入失敗の分類を直接検証するテストは見当たらない。
- 報告（未検証）: 提案: generic-git-analyzer.tsのmakeAnalyzerResultとInitialAnalysisAnalyzer.analyzeの境界を、成功時は{ kind: 'SUCCESS', value: draftInput }、検証済みコミット不一致時は{ kind: 'BASE_COMMIT_MISMATCH' }という判別可能な結果に変更する。不一致はSHA比較箇所から直接returnし、runner.tsはawait成功後の現行Session検査を先に行ってから結果を分岐する。既存の注入Analyzerとそのfixtureを同じ契約に更新し、不正な結果はANALYSIS_FAILEDにする。型付き結果は信頼されたAnalyzerポートの契約であり、任意の例外やGitコマンドの出力に不一致の権限を与えない。
- 報告（未検証）: 提案: factory、guard、コード一覧、failを削除し、入力・Git・パース・制限等の失敗箇所で固定文言の組み込みErrorを直接投げる。runGitは注入コマンドからの同期throw、Promise拒否、非文字列をすべて固定文言のErrorに正規化し、例外のname、code、messageを分類に使わない。defaultGitCommandも生のstderrや例外を伝播しない。Runnerのcatchは一律ANALYSIS_FAILEDとする。Code Graph workerの既存message判定も、Runnerに内部コードを公開する必要がないため単一の固定Errorへ集約できる。
- 報告（未検証）: 提案: tests/unit/initial-analysis/runner.test.tsに、実Analyzerと注入runGitを使った正常な不一致、同期throw・非同期拒否・非文字列・不正SHA、および不一致を装うname/code/messageを持つ例外のケースを追加する。不一致のみBASE_COMMIT_MISMATCH、それ以外はANALYSIS_FAILED、いずれもDraft送信なし・例外詳細やパスの非露出を確認する。Binding不一致とDraft不一致の既存経路もそれぞれ確認する。Sessionまたはgenerationを解析中に変更し、結果と例外の両方について旧Sessionへの送信なし、Journal再送時の結果を検証する。例外時の分類をRESULT_UNCERTAINへ変更するかは既存挙動からの変更として別途判断する。
- 報告（未検証）: 未解決: 実装変更後は対象Unit Test、型検査、必要なIntegration Testを実行し、そのIntegration TestがCIで実行されるか確認する必要がある。今回の調査では実行していない。

## Follow-up

- なし

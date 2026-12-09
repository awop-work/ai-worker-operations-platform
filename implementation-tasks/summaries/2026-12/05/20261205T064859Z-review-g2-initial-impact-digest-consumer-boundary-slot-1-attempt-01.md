# review-g2-initial-impact-digest-consumer-boundary 実行Summary

- Task: review-g2-initial-impact-digest-consumer-boundary
- Worker: slot-1
- Attempt: 079f800a-5b4d-405c-b03e-b14234ab800f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T06:48:59.709Z

## 実行結果

公開Protocolヘルパーの不対サロゲート入力差は既存記録で確認できた。現行Control Planeは該当文字列を含むJSONを受領時に拒否するが、旧製品経路での保存・通知結果と、通常の解析からその文字列が生成されるかは、指定された範囲の証拠だけでは確定できない。

## 変更Path

- なし

## 検証

- 指定範囲の現行ソース、固定commit 26d9455・84ab9b8・11c5bc6、および指定の調査記録を読み取り: 完了。テストの再実行、DB操作、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測: 指定された調査記録 implementation-tasks/summaries/2026-12/05/20261205T064718Z-coordinator-initial-analysis-contract-parity.md は、旧TypeScriptヘルパーが不対サロゲートを含む文字列に対してハッシュを返し、現行Rustではserde_json::Valueへの入力時に拒否されたと報告している。これは公開ヘルパー境界の差であり、製品経路での成功差を示すものではない。
- 報告（未検証）: 観測: 旧Runner 84ab9b8のsrc/initial-analysis/generic-git-analyzer.ts はGit出力をUTF-8文字列として読み、ファイル名とソースを静的解析へ渡す。src/initial-analysis/static-code-graph.ts はパスをanalyzedPathsやsourcePathに、関数識別子のname.textをCode GraphのdisplayNameとidentityKeyに、許可された外部module名をdisplayNameとidentityKeyに入れる。Runnerのsrc/initial-analysis/runner.ts は草案生成後、Supervisorに渡し、提案を追加して送信する。生のソース全体や任意の文字列リテラルがそのままdigestに入る設計ではない。
- 報告（未検証）: 観測: 現行Runnerのcrates/awop-runner/src/analysis/git_snapshot.rsはGit出力をString::from_utf8_lossyで読み、crates/awop-runner/src/analysis/draft.rsはファイル・ディレクトリのpath、identityKey、analysisScope.paths、edgeの参照、unsupportedFormatsのpath、およびCode GraphのanalyzedPaths、nodeのdisplayName・identityKey・sourcePath、edge参照を草案に含める。これらの値はdigest対象となる。UTF-8デコードだけでは不対UTF-16文字列を生成しないが、ソース中のエスケープが静的解析結果に変換される可能性は、この調査では実証していない。
- 報告（未検証）: 観測: 旧Runnerのsrc/initial-analysis/semantic-supervisor.tsと現行Runnerのcrates/awop-runner/src/analysis/draft.rsは、Supervisor提案の生成前に草案をdigestする。旧Protocolのrunner-api/initial-impact-supervisor-proposal.tsと現行Protocolのcrates/awop-protocol/src/rules/runner/impact.rsは、rootのinitialImpactとinitialImpactProposalのみを除外する。したがってSupervisorのAI出力である提案のdisplayName・responsibility等はこのdigestの入力ではない。ネストされた同名フィールドは一般的なヘルパーでは除外されない。
- 報告（未検証）: 観測: 旧Control Plane 26d9455のsrc/app/api/runner/v1/initial-analysis/messages/route.tsはrequest.json()で受け、認証後transport.receiveが完了した場合に204を返す。src/control-server/runner/initial-analysis-runner-draft-ingress.tsは草案を解析し、bindingと提案traceのdigestを検証した後、既存草案の照合またはdraftRepository.createを行う。作成失敗後は同一草案を再読し、なければUNAVAILABLEを返す。旧JSONパースやdigestが進むことだけでは保存成功を意味しない。
- 報告（未検証）: 観測: 現行Control Planeのcrates/awop-control-plane/src/runner_initial_analysis_messages.rsはHTTP本文をserde_json::from_slice::<Value>で処理し、パース失敗時は受領処理やDB transactionの前に400を返す。有効な草案は同ファイルのtransaction内でdigest・bindingを検証し、crates/awop-control-plane/src/runner_initial_analysis_draft.rsで提案traceを検証して草案、履歴、監査を挿入し、commit後に204を返す。
- 報告（未検証）: 観測: prisma/migrations/00000000000012_awop_08_04_baseline_draft/migration.sqlではbaseline_drafts.contentとbaseline_draft_history.after_contentはJSONBである。旧Runnerのsrc/initial-analysis/runner.tsには草案送信失敗時のRESULT_UNCERTAIN、ローカルjournal、および結果通知に関する分岐があるため、Control Planeの草案が保存されないことと、Runner側の一切の状態・通知が存在しないことは同義ではない。
- 報告（未検証）: 未解決: 依頼が参照する既存の隔離PostgreSQL検証結果は、指定された調査記録にも会話にも具体的な結果として含まれていない。従って、代表的な不対文字列について旧Prisma/PostgreSQL経由で拒否されるのか、文字が置換されて保存されるのか、transaction・Runner journal・通知がどうなるのかを観測事実として断定できない。現行HTTPの早期拒否はソースから確認できる。
- 報告（未検証）: 提案: 現時点で移植修正を要求する製品上の成功差は確立していない。最小の追加確認は、既存の隔離PostgreSQL証拠を提供してもらい、代表的な草案内の不対文字列について旧経路の保存値、草案・履歴・監査のtransaction結果、Runner journalと結果通知を確認すること。通常生成の到達性が必要なら、ソースの識別子エスケープが旧静的解析のCode Graphへ実際に不対文字列として出力されるかを、既存の局所証拠で確認する。今回は新環境やDB書き込みを行っていない。

## Follow-up

- 既に観測された隔離PostgreSQL検証結果の所在または結果を提示してください。保存値とtransaction結果を照合するために必要です。

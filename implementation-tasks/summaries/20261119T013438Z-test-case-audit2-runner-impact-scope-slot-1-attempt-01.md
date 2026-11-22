# test-case-audit2-runner-impact-scope 実行Summary

- Task: test-case-audit2-runner-impact-scope
- Worker: slot-1
- Attempt: 5f55fe06-16a0-4e99-930b-05a22d4e3b91
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T01:34:38.309Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定46宣言を照合し、すべて残すと判断した。既定Runnerの新規解析経路と、仕様に定められた保存済み結果の表示は別である。テストは読み取り専用で調査し、実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/request-impact-analysis.test.ts|102|残す|両Providerの中立な読取実行後、再配送で同一結果を返し再実行しないこととworkspace削除を確認。故障時は二重実行や情報残存が起こる|runner:src/runtime/runner-conversation-production-host.ts:290、runner:tests/integration/request-impact-analysis.test.ts:103: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|122|残す|他Repository・逸脱Path・絶対Path・不正形式のProvider出力を配送前に拒否。故障時は不正候補やローカル情報が届く|runner:src/runtime/cli-adapters/local-cli-adapter.ts:772、runner:tests/integration/request-impact-analysis.test.ts:116: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|130|残す|理由未指定のMap欠落時に候補なしと制約を返せることを確認。故障時は情報不足の結果を正常に返せない|runner:src/runtime/request-impact-analysis.ts:15、runner:tests/integration/request-impact-analysis.test.ts:130: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|139|残す|Provider失敗と出力量超過を安全停止へ変換し候補を送らない。故障時は失敗結果の誤配送や資源超過が生じる|runner:src/runtime/cli-adapters/local-cli-adapter.ts:746、runner:tests/integration/request-impact-analysis.test.ts:138: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|150|残す|所有者・session・登録・同意が無効なとき起動前に停止。故障時は権限のない解析が動く|runner:src/runtime/runner-conversation-production-host.ts:270、runner:tests/integration/request-impact-analysis.test.ts:149: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|162|残す|直接CLI入口で信頼済みclaimを迂回した手動解析を拒否。故障時は認証された配送経路を通さず起動する|runner:tests/integration/request-impact-analysis.test.ts:162、runner:src/runtime/runner-conversation.ts:670: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|169|残す|64 KiB超のMap末尾Nodeを両Providerが詳細ファイルから参照。故障時は後半の正当な候補が失われる|runner:tests/fixtures/request-impact-analysis-provider.ts:37、runner:tests/integration/request-impact-analysis.test.ts:169: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|185|残す|Provider準備中に同意が取り消された後は結果を配送しない。起動前拒否の150行とは時点が異なり、故障時は失効後の候補を送る|runner:src/runtime/runner-conversation-production-host.ts:329、runner:tests/integration/request-impact-analysis.test.ts:185: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|193|残す|詳細読取後の停止で子processを終了しprivate workspaceを削除。故障時はprocessや機微なsnapshotが残る|runner:src/runtime/cli-adapters/local-cli-adapter.ts:814、runner:tests/integration/request-impact-analysis.test.ts:193: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|209|残す|snapshotや追加情報の秘密・絶対Path、入力サイズ超過をProvider起動前に拒否。故障時は情報送出や資源超過が起こる|runner:src/runtime/cli-adapters/local-cli-adapter.ts:664、runner:tests/integration/request-impact-analysis.test.ts:208: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|221|残す|副作用のあるtoJSONを一度だけ評価し検査済み値を渡す。故障時は検査後に別の秘密値がworkspaceへ入る|runner:src/runtime/cli-adapters/local-cli-adapter.ts:689、runner:tests/integration/request-impact-analysis.test.ts:221: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|231|残す|引用された秘密キーや埋込みJSONをworkspace作成前に拒否。209行の起動前拒否に加えファイル作成前を検証し、故障時は秘密が一時保存される|runner:src/runtime/cli-adapters/local-cli-adapter.ts:686、runner:tests/integration/request-impact-analysis.test.ts:231: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|253|残す|空の秘密placeholderと通常説明を両Providerで受け付ける。過剰検知時は無害な解析が停止する|runner:src/runtime/cli-adapters/local-cli-adapter.ts:665、runner:tests/integration/request-impact-analysis.test.ts:253: 静的照合
- CASE|tests/integration/request-impact-analysis.test.ts|264|残す|Map未解析・下書き未確認・確定Map取得不能の理由が両Providerのsnapshotに渡り、制約付き結果を受理できる。故障時は段階の異なる状態を正しく伝える材料が失われる。fixtureはAIの判断品質自体を検証しない|runner:tests/fixtures/request-impact-analysis-provider.ts:37、runner:src/runtime/request-impact-analysis.ts:15: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|25|残す|Graph Nodeを引用した手動結果を専用parserで受け、intake parserでは拒否。故障時は操作種別や結果が混同される|runner:src/runtime/cli-adapters/local-cli-adapter.ts:772、runner:tests/unit/request-impact-analysis.test.ts:25: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|36|残す|Claudeのstructuredと文字列envelopeを受理しerror envelopeを拒否。故障時は正常結果の停止または失敗結果の受理が起こる|runner:src/runtime/request-impact-analysis.ts:31、runner:tests/unit/request-impact-analysis.test.ts:36: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|44|残す|候補なし・制約なしとMap不足による制約ありの双方を受理。故障時は異なる意味の空結果を扱えない|runner:src/runtime/request-impact-analysis.ts:15、runner:tests/unit/request-impact-analysis.test.ts:44: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|59|残す|外部Repository・古いMap・架空Node／Path・不正relationを拒否。故障時は現在の根拠にない候補が受理される|runner:src/runtime/request-impact-analysis.ts:14、runner:tests/unit/request-impact-analysis.test.ts:53: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|66|残す|他操作identityとdraft／text混入を拒否。故障時は別操作結果のなりすましや解析と仕様案の混同が起こる|runner:src/runtime/request-impact-analysis.ts:22、runner:tests/unit/request-impact-analysis.test.ts:66: 静的照合
- CASE|tests/unit/request-impact-analysis.test.ts|75|残す|手動解析instructionに候補と参照の区別、不足時の制約、出力上限が含まれることを確認。欠落時はProviderが過大な候補や断定を返しやすくなる。文言検査でありAIの実判断は保証しない|runner:src/runtime/request-impact-analysis.ts:11、runner:tests/unit/request-impact-analysis.test.ts:75: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|62|残す|Aのみ変更しBを参照とするdraftを保持。故障時は参照Repositoryが変更対象に混入する、または正当なdraftが失われる|spec:requirements/03-request-contract.md:173、runner:tests/unit/request-intake-scope-assessment.test.ts:62: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|69|残す|両Repositoryに根拠ある変更が必要なdraftを受理。故障時は正当な複数Repositoryの仕様を作れない|spec:requirements/03-request-contract.md:173、runner:tests/unit/request-intake-scope-assessment.test.ts:69: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|84|残す|無関係候補をNO_CHANGEとして保持。参照のみの場合とは判断が異なり、故障時は無関係な対象を含めるか正当なdraftを拒否する|runner:src/runtime/request-intake-conversation.ts:27、runner:tests/unit/request-intake-scope-assessment.test.ts:84: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|92|残す|必要なMap欠落または省略時に意図の確認をdraftなしで受理。故障時は確認を進められないか、不十分な根拠で仕様が作られる|runner:src/runtime/request-intake-conversation.ts:29、runner:tests/unit/request-intake-scope-assessment.test.ts:92: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|101|残す|Map上のDirectoryを根拠に新規子Pathを正確なscopeとして受理。故障時は正当な新規ファイルを含むdraftが拒否される|runner:src/runtime/request-intake-conversation.ts:28、runner:tests/unit/request-intake-scope-assessment.test.ts:101: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|126|残す|候補評価欠落・不確実性・古いMap・Node／scope不一致などのdraftを修復せず拒否。これは承認前の提案検証であり、実行時のscope逸脱とは別。故障時は根拠のない承認範囲が提示される|spec:requirements/03-request-contract.md:171、runner:tests/unit/request-intake-scope-assessment.test.ts:111: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|131|残す|変更対象のMapが欠落したdraftを拒否。非対象Mapの欠落を扱う92行とは異なり、故障時は対象変更の根拠を検証できない|runner:src/runtime/request-intake-conversation.ts:28、runner:tests/unit/request-intake-scope-assessment.test.ts:131: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|136|残す|Claude envelopeでも現在Mapと主張されたidentityを検証。故障時はenvelope経由で古い根拠や他操作identityを通す|runner:src/runtime/request-intake-conversation.ts:54、runner:tests/unit/request-intake-scope-assessment.test.ts:136: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|148|残す|旧Context 1／2のdraftを架空のassessmentなしで読み取る。故障時は旧形式との互換性が失われる|runner:src/runtime/request-intake-conversation.ts:23、runner:tests/unit/request-intake-scope-assessment.test.ts:148: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|162|残す|Providerへの指示に反実仮想、最小対象、不確実時の停止と旧Contextの区別を保持。欠落時は関連性だけで対象を広げ得る。文言検査はAIの実判断を保証しない|runner:src/runtime/request-intake-conversation.ts:23、spec:requirements/03-request-contract.md:173: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|171|残す|承認範囲と承認後の技術調査の段階を指示で区別。欠落時は技術詳細の不足だけで承認が止まる、または未承認調査を約束し得る|runner:src/runtime/request-intake-conversation.ts:29、spec:requirements/03-request-contract.md:111: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|178|残す|既知の画面scopeと未知の保存先を区別し、risk・承認後Explore・範囲外なら再承認を含むdraftを受理。故障時は技術的不確実性を理由に正当な限定承認ができない|runner:src/runtime/request-intake-conversation.ts:29、runner:tests/unit/request-intake-scope-assessment.test.ts:178: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|203|残す|旧公開Decisionは読める一方、新Context 3 producerは同一応答の影響分析を必須とする。故障時は旧結果互換か新規仕様の保存要件が壊れる|spec:requirements/03-request-contract.md:177、spec:requirements/03-request-contract.md:181、runner:src/runtime/request-intake-conversation.ts:97: 静的照合
- CASE|tests/unit/request-intake-scope-assessment.test.ts|214|残す|仕様と影響を同一応答で作り、候補でscopeを拡張せず別AI呼出しをしない指示を確認。欠落時は保存結果と仕様が分離し得る|spec:requirements/03-request-contract.md:177、runner:src/runtime/request-intake-conversation.ts:30: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|25|残す|Provider進捗にローカル絶対Pathがあっても最終回答だけを返す。故障時は進捗漏えいまたは安全な最終回答の誤停止が起こる|runner:src/runtime/cli-adapters/local-cli-adapter.ts:751、runner:tests/unit/conversation-path-boundary.test.ts:25: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|38|残す|信頼root内の参照を許し、symlink・親階層・符号化・絶対Pathの逸脱を拒否。故障時は外部Path漏えいか正当な参照の停止が起こる|runner:src/runtime/cli-adapters/conversation-path-boundary.ts:80、runner:tests/unit/conversation-path-boundary.test.ts:38: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|70|残す|独自parserが返した最終結果にも秘密・サイズ・Path検査を適用。故障時はparser経由で機微情報を配送する|runner:src/runtime/cli-adapters/local-cli-adapter.ts:797、runner:tests/unit/conversation-path-boundary.test.ts:70: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|105|残す|dotfileや引用ファイル名には信頼rootを要し、外向き・dangling symlinkを拒否。故障時はローカル参照が漏れるか普通の文章が停止する|runner:src/runtime/cli-adapters/conversation-path-boundary.ts:80、runner:tests/unit/conversation-path-boundary.test.ts:105: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|135|残す|構造化された質問choicesにもPathと秘密検査を適用。故障時は本文以外の選択肢から機微情報が漏れる|runner:src/runtime/cli-adapters/conversation-path-boundary.ts:150、runner:tests/unit/conversation-path-boundary.test.ts:135: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|166|残す|日本語の括弧・句読点に接する安全なPathを受理し、危険なPathを拒否。故障時は日本語応答の誤停止や外部Path漏えいが起こる|runner:src/runtime/cli-adapters/conversation-path-boundary.ts:137、runner:tests/unit/conversation-path-boundary.test.ts:166: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|178|残す|ローカルrootのないContext 3で許可済みRepository名とMap参照だけを扱い、未知・逸脱・秘密Pathを拒否。故障時は正当な会話の停止や未許可参照の送出が起こる|runner:src/runtime/cli-adapters/conversation-path-boundary.ts:121、runner:tests/unit/conversation-path-boundary.test.ts:178: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|228|残す|Graphだけに存在するPathとMapのroot Directoryを論理参照として扱い、逸脱Pathは拒否。故障時は提供済みGraph参照が使えない|runner:src/runtime/cli-adapters/conversation-path-boundary.ts:127、runner:tests/unit/conversation-path-boundary.test.ts:228: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|249|残す|動的・並列・グループrouteや空白を含む提供済みPathを構造化scopeと文章で受理し、未知・逸脱を拒否。故障時は正当なrouteの仕様化が止まる|spec:requirements/03-request-contract.md:175、runner:tests/unit/conversation-path-boundary.test.ts:249: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|272|残す|承認済みgoalの完全一致例外でも相対Pathの正規性を検査。故障時は承認文を通じて秘密・逸脱Pathが許される|runner:src/runtime/cli-adapters/conversation-path-boundary.ts:70、runner:src/runtime/cli-adapters/conversation-path-boundary.ts:158: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|280|残す|確認質問中のHTTP method付きAPI endpointをファイルPathと誤認しない。故障時は通常のAPI仕様相談が停止する|runner:tests/unit/conversation-path-boundary.test.ts:280、runner:src/runtime/cli-adapters/conversation-path-boundary.ts:137: 静的照合
- CASE|tests/unit/conversation-path-boundary.test.ts|290|残す|HTTP methodを付けてもローカルPath・逸脱・秘密Pathを免除しない。280行の許容条件とは逆側の境界で、故障時は情報が漏れる|runner:tests/unit/conversation-path-boundary.test.ts:290、runner:src/runtime/cli-adapters/conversation-path-boundary.ts:137: 静的照合

## Findings

- 報告（未検証）: 既定のRunner構成は remote-cancel-production-host.ts:930 でinstalled supervisorを作り、同:1129でconversation hostへ接続する。Context 3の新規仕様作成は request-intake-conversation.ts:30 の同一応答内解析を使い、手動REQUEST_IMPACT_ANALYSISも local-cli-adapter.ts:772 に到達可能な別分岐として残る。
- 報告（未検証）: requirements/03-request-contract.md:177-181 は新規仕様と影響の同時生成・保存を定め、保存済み結果の取得や再表示で追加解析を始めない。手動解析のfixture成功を、保存済み結果の表示経路や現在のUIからの起動可能性の証明とは扱っていない。
- 報告（未検証）: 各結果は近接ケースとの故障条件を比較した保守的な削除可否判断である。合成Providerの応答やinstructionの文字列検査は、実際のAIが意味を理解して正しく判断することを証明しない。
- 報告（未検証）: package.json:15-23 と .github/workflows/ci.yml:72-87 を静的に確認し、対象unitとintegrationが別コマンドでCIに含まれることを確認した。制約に従いテスト、実App、DBは実行していない。

## Follow-up

- なし

# test-case-audit2-web-maps-interaction 実行Summary

- Task: test-case-audit2-web-maps-interaction
- Worker: slot-3
- Attempt: 1ba6f09d-8083-480b-9c14-643c9196257f
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-18T16:41:15.679Z

## 実行結果

指定された56宣言を列挙し、製品経路と照合できたものを判定した。11宣言は近接テストまたは実際の利用経路との照合が不足しているため未判定とした。固定コミットのHEADを確認し、ファイル変更やテスト実行はしていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: bf75211f7c29143edc6ad84e885b56c76a5d126a
- CASE|tests/project-maps/logic.test.ts|112|残す|選択RepositoryのMapを取得した際、Version・ノード・関係・Evidence・未確認情報や対象不一致の扱いが壊れると誤った構成を表示する。|src/app/project-maps/project-maps-logic.ts:539、src/app/project-maps/project-maps-logic.ts:582: 静的照合
- CASE|tests/project-maps/logic.test.ts|138|残す|未作成と空Mapの応答、および絶対パスを含むノードを扱う際、状態表示や公開可能な値の検証が壊れる。|src/app/project-maps/project-maps-logic.ts:421、src/app/project-maps/project-maps-logic.ts:582: 静的照合
- CASE|tests/project-maps/logic.test.ts|176|残す|Draft確認待ちとDraft参照の対応が崩れた応答を受けると、必要な下書きを表示できない、または不整合な下書きを表示する。|src/app/project-maps/project-maps-logic.ts:582、requirements/09-interface-and-artifacts.md@a86d5402:99: 静的照合
- CASE|tests/project-maps/logic.test.ts|190|残す|Repository未選択でMapやDraftが返る不整合を受理すると、対象不明の構成を表示する。|src/app/project-maps/project-maps-logic.ts:582: 静的照合
- CASE|tests/project-maps/logic.test.ts|206|未判定|不正な選択の拒否に加えてProxyによる内部読取順を検証している。通常のJSON応答で読取順が観測可能な故障に結び付くか、拒否部分の代替範囲を確認する必要がある。|tests/project-maps/logic.test.ts:190、src/app/project-maps/project-maps-logic.ts:582: 静的照合
- CASE|tests/project-maps/logic.test.ts|241|未判定|DraftのScopeと内容保持が表示経路で必要な範囲、および近接テストによる代替を確認できていない。|src/app/project-maps/project-maps-logic.ts:437、tests/project-maps/logic.test.ts:241: 静的照合
- CASE|tests/project-maps/logic.test.ts|252|残す|手動再分析でBranch・読み取り専用条件・接続可能Runnerが不足した際、開始入力を生成すると誤った条件で操作できる。|src/app/project-maps/project-maps.tsx:913、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/logic.test.ts|271|未判定|Taskを持たない再開可能応答の解析は確認したが、自動初期解析への仕様変更後にこの応答がWebの実経路で到達するか確認が必要。|tests/project-maps/logic.test.ts:271、src/app/project-maps/project-maps-api.ts:415、requirements/09-interface-and-artifacts.md@a86d5402:87: 静的照合
- CASE|tests/project-maps/logic.test.ts|296|未判定|Bindingの不正値拒否とProxyによる読取順を同一宣言で検証している。手動再分析応答の契約と不正Binding拒否の代替を確認し、順序部分と分けて判断する必要がある。|tests/project-maps/logic.test.ts:296、src/app/project-maps/project-maps-api.ts:415: 静的照合
- CASE|tests/project-maps/logic.test.ts|340|残す|手動再分析の候補と条件のIDが欠落・不一致の場合、誤ったRepositoryやRunnerで開始可能と表示することを防ぐ。|src/app/project-maps/project-maps-api.ts:334、src/app/project-maps/project-maps.tsx:913、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/logic.test.ts|368|未判定|getterを呼ばない検証とnullable値の検証を含む。JSON通信での実到達性と、nullable値の実質的な代替を個別に照合する必要がある。|tests/project-maps/logic.test.ts:368、src/app/project-maps/project-maps-logic.ts:343: 静的照合
- CASE|tests/project-maps/logic.test.ts|409|未判定|不正な公開テキストの拒否とProxyによる読取順を組み合わせている。安全な文字列の代替検証と、順序が通常応答で与える影響の確認が必要。|tests/project-maps/logic.test.ts:409、src/app/project-maps/project-maps-logic.ts:421: 静的照合
- CASE|tests/project-maps/logic.test.ts|436|未判定|状態と開始不可理由の文言を検証するが、現行の再分析画面で各理由が表示される経路と代替テストを照合できていない。|tests/project-maps/logic.test.ts:436、src/app/project-maps/project-maps.tsx:1087: 静的照合
- CASE|tests/project-maps/logic.test.ts|449|残す|選択Repositoryと表示Map種別の最終更新時刻を混同すると、別Repositoryの鮮度を利用者に示す。|tests/project-maps/logic.test.ts:449、tests/project-maps/interaction.integration.test.ts:358: 静的照合
- CASE|tests/project-maps/logic.test.ts|459|残す|進捗DTOの欠落・不正値・余分な属性を扱う際、進捗表示が壊れたり不要な値がClientへ残ったりする。|src/app/project-maps/project-maps-logic.ts:633、src/app/project-maps/project-maps-logic.ts:654、requirements/09-interface-and-artifacts.md@a86d5402:97: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|121|残す|手動再分析の確認ダイアログでチェック前に開始可能になると、対象と読み取り専用条件を確認せず操作できる。|tests/project-maps/interaction.integration.test.ts:121、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|154|残す|再分析の確認ダイアログでTabが外へ抜けると、キーボード利用者が操作対象を見失う。進捗ダイアログの別テストは別の表示経路である。|tests/project-maps/interaction.integration.test.ts:154、tests/project-maps/interaction.integration.test.ts:1014: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|196|残す|Draft確認画面で不要な編集・保存欄が再表示されたり、明示的な確定操作が失われたりする。|tests/project-maps/interaction.integration.test.ts:196、requirements/09-interface-and-artifacts.md@a86d5402:93: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|330|残す|ViewerがRepositoryを切り替える際、対象Mapが切り替わらない、またはAdmin向け条件取得を行う。|tests/project-maps/interaction.integration.test.ts:330、requirements/08-maps.md:132: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|358|残す|Viewerが選択中Repositoryを手動更新したとき、別対象のMapを表示したり、Admin専用条件を取得したりする。|tests/project-maps/interaction.integration.test.ts:358、requirements/08-maps.md:134: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|415|未判定|Repository切替直後の古いDraft操作を呼ぶが、assertionはDraft読取回数のみで、遷移mutationが発生しないことを直接確認していない。製品経路と代替検証の照合が必要。|tests/project-maps/interaction.integration.test.ts:415、tests/project-maps/interaction.integration.test.ts:493: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|427|残す|再分析中にRepositoryとRunnerを変更し応答が逆順に返ると、古い条件で確認画面やPOSTを作る。|tests/project-maps/interaction.integration.test.ts:427、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|474|残す|条件の再取得後に先行要求が失敗すると、新しい正常状態を古い失敗で上書きし再分析を妨げる。|tests/project-maps/interaction.integration.test.ts:474、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|493|残す|再分析の確認後に対象変更や条件取得失敗が起きた際、古い確認から誤対象へPOSTする。|tests/project-maps/interaction.integration.test.ts:493、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|535|残す|選択したRepositoryへのアクセスが失われた際、既定候補への復帰や説明が壊れると利用者が行き止まりになる。|tests/project-maps/interaction.integration.test.ts:535、src/app/project-maps/project-maps.tsx:922: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|556|未判定|候補なしとRunner選択解除の両方を含む。現行画面で候補なしの分岐に到達する条件と近接テストの代替範囲を確認する必要がある。|tests/project-maps/interaction.integration.test.ts:556、src/app/project-maps/project-maps.tsx:913: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|578|残す|再分析POSTの処理中・競合失敗時に確認状態を適切に無効化しないと、古い条件で再送できる。|tests/project-maps/interaction.integration.test.ts:578、src/app/project-maps/project-maps.tsx:972: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|625|残す|Adminの再分析条件取得中に対象変更・画面離脱すると、遅延応答が別対象を上書きしたり定期取得が残ったりする。|tests/project-maps/interaction.integration.test.ts:625、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|660|残す|再分析モーダルの取得失敗中に進捗が古くなった場合、古い報告を現在の進捗と誤認したり期限切れを見落としたりする。|tests/project-maps/interaction.integration.test.ts:660、src/app/project-maps/project-maps-logic.ts:170、requirements/09-interface-and-artifacts.md@a86d5402:103: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|695|残す|Adminの解析条件応答がDraft確認待ちへ変わった際、Draft取得やモーダルからの移行が壊れると結果を確認できない。|tests/project-maps/interaction.integration.test.ts:695、src/app/project-maps/project-maps.tsx:769、requirements/09-interface-and-artifacts.md@a86d5402:99: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|727|残す|自動Draft取得が失敗した際、エラーが隠れるか手動再取得できないと利用者が復帰できない。|tests/project-maps/interaction.integration.test.ts:727、requirements/09-interface-and-artifacts.md@a86d5402:99: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|750|未判定|保留中の進捗取得を残して離脱する場合のタイマー停止とPOSTなしを確認するが、応答フェンス自体の観測は限定的。625との統合で何を残すべきか実経路を追加照合する必要がある。|tests/project-maps/interaction.integration.test.ts:750、tests/project-maps/interaction.integration.test.ts:625: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|771|残す|Adminが自分のDraftを確定するとき、提出・確定の順序や失敗時停止が壊れると未提出の確定や不適切な後続操作につながる。|tests/project-maps/interaction.integration.test.ts:770、requirements/09-interface-and-artifacts.md@a86d5402:93: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|811|残す|他者の未提出Draftに対する確定操作を誤って進めると、提出・確定の役割境界を利用者に誤って示す。最終認可はサーバー側である。|tests/project-maps/interaction.integration.test.ts:810、requirements/09-interface-and-artifacts.md@a86d5402:93: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|851|未判定|Deep link対象のMap選択と再取得を検証する一方、未登録RepositoryでAdmin条件取得も期待する。最新版の進捗専用仕様との整合と代替が必要。|tests/project-maps/interaction.integration.test.ts:851、requirements/09-interface-and-artifacts.md@a86d5402:89、requirements/09-interface-and-artifacts.md@a86d5402:95: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|882|残す|Draft確認待ちで画面を開いたとき進捗モーダルが自動表示されると、表示すべきDraftを遮る。|tests/project-maps/interaction.integration.test.ts:882、requirements/09-interface-and-artifacts.md@a86d5402:101: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|893|残す|Draft詳細の初回取得失敗時に進捗モーダルがエラーを隠すと、失敗を認識して復帰できない。|tests/project-maps/interaction.integration.test.ts:893、requirements/09-interface-and-artifacts.md@a86d5402:99: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|904|残す|Draft確認待ちRepositoryへの切替時、読取前に誤ったモーダルが出るか、読取後に対象Draftが表示されない。|tests/project-maps/interaction.integration.test.ts:904、requirements/09-interface-and-artifacts.md@a86d5402:101: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|922|残す|現行Mapが存在しても選択Repositoryの初期解析が進行中なら進捗を表示する必要があり、Mapの有無だけで隠すと進行状況を見失う。|tests/project-maps/interaction.integration.test.ts:922、src/app/project-maps/project-maps.tsx:656、requirements/09-interface-and-artifacts.md@a86d5402:101: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|932|残す|未解析Repositoryへのアクセス後、閉じた進捗が再取得で勝手に開き直す、または明示的に再表示できない。アクセス自体による開始も防ぐ。|tests/project-maps/interaction.integration.test.ts:932、requirements/09-interface-and-artifacts.md@a86d5402:89: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|951|残す|Repository切替時に先行する未登録対象の応答が遅れて届くと、現在対象に誤った進捗モーダルが現れる。|tests/project-maps/interaction.integration.test.ts:951、src/app/project-maps/project-maps.tsx:922: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|969|残す|別Repositoryに確定MapがあるProjectで未解析対象に切り替えた際、Project全体を解析済みと誤認して進捗を表示しない。|tests/project-maps/interaction.integration.test.ts:969、requirements/08-maps.md:132、requirements/09-interface-and-artifacts.md@a86d5402:101: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|981|残す|初回Map取得の保留中または失敗時に未解析と決めつけてモーダルを開くと、不明状態を誤表示する。|tests/project-maps/interaction.integration.test.ts:981、src/app/project-maps/project-maps.tsx:673: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|991|残す|再分析モーダルから確認へ進みキャンセルする際、元画面へ戻れないか明示確認なしにPOSTする。|tests/project-maps/interaction.integration.test.ts:991、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1005|残す|Member・Viewerが未解析Repositoryの進捗を開いた際、Admin専用条件取得や開始操作が現れる。|tests/project-maps/interaction.integration.test.ts:1005、requirements/09-interface-and-artifacts.md@a86d5402:89: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1014|残す|進捗モーダルでTab・Escape・フォーカス復帰が壊れるとキーボード利用者が閉じられない、または操作位置を失う。|tests/project-maps/interaction.integration.test.ts:1014、src/app/project-maps/project-maps.tsx:886: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1042|残す|初回取得後の進捗モーダルで内部クリックを背景クリックと誤認すると、内容確認中に閉じる。|tests/project-maps/interaction.integration.test.ts:1042、src/app/project-maps/project-maps.tsx:1253: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1057|残す|確定Mapの各タブで再分析入口が失われる、または初期解析操作が現れると、利用者が正しい操作を選べない。|tests/project-maps/interaction.integration.test.ts:1057、requirements/09-interface-and-artifacts.md@a86d5402:89、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1076|残す|確定済みCode Graphの再分析操作で明示意図が条件取得・確認・POSTの間に失われると、意図しない要求や開始拒否につながる。|tests/project-maps/interaction.integration.test.ts:1076、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1102|残す|再分析確認後にRunnerが停止・オフラインへ変化した場合、古い確認が有効なままだと不適切な開始要求を送る。|tests/project-maps/interaction.integration.test.ts:1102、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1135|残す|Runner状態を取得できないとき古い利用可能状態を表示すると、再分析を開始可能と誤認する。|tests/project-maps/interaction.integration.test.ts:1135、requirements/09-interface-and-artifacts.md@a86d5402:91: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1145|未判定|Code Graphの読込関係・呼出関係の切替を検証する。表示経路の仕様と近接する表示テストとの重複を確認できていない。|tests/project-maps/interaction.integration.test.ts:1145、src/app/project-maps/code-graph.tsx:1: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1167|残す|Member・Viewerの選択対象で5秒取得、閉じた状態の維持、旧対象の遅延応答遮断が壊れると、誤った進捗を表示する。Admin条件取得とは別経路。|tests/project-maps/interaction.integration.test.ts:1167、src/app/project-maps/project-maps.tsx:813、requirements/09-interface-and-artifacts.md@a86d5402:103: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1214|残す|Member・ViewerでDraft確認待ちとなった際、同じBindingの重複取得や表示済み内容の上書きが起きると確認中の内容を失う。|tests/project-maps/interaction.integration.test.ts:1214、requirements/09-interface-and-artifacts.md@a86d5402:99: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1245|残す|未選択または終了済み対象を定期取得し続けると、不要な要求が継続し現在の進捗対象を誤る。|tests/project-maps/interaction.integration.test.ts:1245、src/app/project-maps/project-maps.tsx:810、requirements/09-interface-and-artifacts.md@a86d5402:103: 静的照合
- CASE|tests/project-maps/interaction.integration.test.ts|1264|残す|Member・Viewerの進捗取得が一時失敗して後に明示失敗となる場合、最終確認状態や失敗理由を見失い、終了後も取得し続ける。|tests/project-maps/interaction.integration.test.ts:1264、requirements/09-interface-and-artifacts.md@a86d5402:97、requirements/09-interface-and-artifacts.md@a86d5402:103: 静的照合

## Findings

- 報告（未検証）: requirements/09-interface-and-artifacts.md@a86d5402:87-101はRepository登録後の自動初期解析と進捗専用モーダルを具体化している。requirements/08-maps.md:136の旧来の明示開始記述だけを根拠に、初期解析の開始UIを残す判断はできない。
- 報告（未検証）: 再分析は現行仕様でも明示操作であり、Runner状態と確認の検証は引き続き対象になる。
- 報告（未検証）: 未判定の宣言を削除するには、各CASEに記載した実到達性または代替テストの照合が必要。

## Follow-up

- 未判定11宣言について、製品経路と近接テストを追加照合し、削除可能な場合は維持すべき検証を具体的に指定する。

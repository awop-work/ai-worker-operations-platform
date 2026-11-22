# test-case-audit2-cp-human-gate-api 実行Summary

- Task: test-case-audit2-cp-human-gate-api
- Worker: slot-1
- Attempt: 179f0859-d2f0-4ff5-b921-73c3fe875438
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:08:09.880Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と作業ツリーの一致を確認し、指定された22宣言をそれぞれ判定した。18件は残し、4件は削除可能と判断した。判定は静的調査に基づき、テストや実DBは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD / git status --short / git cat-file -t e093d39b45979b5e05303a6bb7f6600b8e4b0c6f: HEADは指定コミットと一致し、作業ツリーはクリーン。指定オブジェクトはコミット。
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|313|残す|不正なchoice、必須値不足、actorId注入が入力検証を通ると、判断の誤処理やサーバー所有の主体情報の混入につながる。近い別テストは正常なRETURN・RESUBMIT等を確認するが、この不正入力群を代替しない。|src/app/api/projects/[projectId]/human-gates/route-input.ts:376、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:140、tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:177: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|357|残す|永続reasonに余分な秘密情報やローカルパスが混入した場合、固定DTOへの投影が崩れるとBrowserへ漏れる。未割当Gateの別テストは近いが、この入力と固定キー全体の確認を代替しない。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:493、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:492、tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:214: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|402|残す|認証が返す実際の拡張session形状を拒否すると正当な利用者がGateを使えず、未知フィールドを許すと認証境界の前提が変わる。|src/app/api/projects/[projectId]/human-gates/route-input.ts:586、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:341: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|415|削除可|依存repositoryのgetter呼び出し順と回数だけを固定し、実際の一覧応答や認可の成否を検証しない。通常のproduction依存解決ではこの順序自体に利用者向けの意味は見いだせず、順序を変えても製品挙動が変わらなければ故障ではない。|src/app/api/projects/[projectId]/human-gates/route-implementation.ts:146、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:222、tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:643: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|432|残す|保存された操作結果のcommentにローカルパスが入ったとき、投影時の検査が外れると応答に露出する。Gate本体のreason投影とは別の操作結果経路である。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:590、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:612、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:226: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|452|残す|DB由来のGate行やreasonの必須値・状態・詳細が不正な場合、検証漏れは不正な判断対象や履歴をBrowserに提示する。別の操作結果検証はGate本体の複合フィールドを対象としない。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:493、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:492: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|471|残す|操作結果のID、決定番号、日時、状態などが欠落・不正でも成功応答にすると、Browserが誤った結果や監査参照を受け取る。Gate本体の検証とは別経路。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:566、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:612、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:226: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|493|削除可|不正IDを拒否した後も残りのproperty descriptorを決まった順に読むこと自体は、通常のDB行からの応答に必要な契約ではない。不正IDを拒否する観測可能な結果は452行のケースが代替する。|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:452、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:485: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|507|削除可|descriptorの読み取り順や重複回数は内部実装の観測であり、通常の保存結果に対するAPI契約ではない。不正ID・commentの拒否は471行、submittedByUserIdとdecisionの代替名の受理は588行で確認される。|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:471、tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:588、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:575: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|548|残す|日時の正規化、欠落commentのnull化、bigintの安全な数値化や固定キーが崩れると、Browserが結果を解釈できないか精度を失う。freezeやキー順だけを目的とする部分は内部実装への依存だが、宣言全体は削除できない。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:213、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:566、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:222: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|573|残す|別Projectや別Gateに属する操作結果が返された場合、対象への結合検査が外れると別対象の結果を成功応答として返し得る。入力不変性のassertion単独ではなく、識別子結合が必要。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:493、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:612、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:226: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|588|残す|decisionとresubmissionの結果は異なる主体フィールドを持つ。無効な優先フィールドから別名へ黙ってフォールバックすると、誤った主体や判断を成功結果として表示し得る。|src/app/api/projects/[projectId]/human-gates/route-serialization.ts:148、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:590、tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:287: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|610|残す|想定外のrepository結果で継承値やaccessorを実データとして扱うと、主体・Gate識別子の検証を迂回し得る。proxyの読み取り順を固定する493・507とは異なり、getterを実行せず拒否する境界を確認している。|src/app/api/projects/[projectId]/human-gates/route-input.ts:89、src/app/api/projects/[projectId]/human-gates/route-input.ts:100、src/app/api/projects/[projectId]/human-gates/route-serialization.ts:493: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|643|残す|一覧要求で認証済み主体や未割当Gateへの権限を渡し損ねると、見えるGateの範囲が誤る。現在の承認者を先に並べる挙動も確認する。実DBのactor-contextテストは近いが、この複数Gateの順序と渡したviewerを同時には代替しない。|src/app/api/projects/[projectId]/human-gates/route-implementation.ts:466、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:476、requirements/09-interface-and-artifacts.md:58、tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:335: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|676|残す|Browserの各判断と再提出を誤ったrepositoryへ渡す、またはactorやProjectをクライアント値から作ると、誤った主体・対象の操作になる。実DBテストは状態遷移を補完するが、このモック境界でのserver-owned fieldsの検証を代替しない。|src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:190、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:201、requirements/07-conflict-and-gates.md:301: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|739|残す|CSRF不備、古いversion、現承認者以外の要求を入口で拒否できなければ、不正または古い判断が書き込みportへ到達する。各条件で書き込みが呼ばれないことを確認する。|src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:134、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:167、requirements/07-conflict-and-gates.md:301: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|776|残す|未検証のProjectContextをread repositoryが受け入れると、Project境界を保証する前提が崩れる。807行はviewer入力を検証し、こちらのitem readのProjectContext検証は代替しない。|src/control-server/persistence/human-gate-read-repository.ts:212、src/control-server/persistence/human-gate-read-repository.ts:332、tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:807: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|794|削除可|DB読取が要求と異なるGate IDを返す場合、別Gateの操作を防ぐ必要がある。この故障は853行で同じread repositoryに異なるIDを返させ、item routeが503を返し書き込みを行わないことまで確認している。repositoryがthrowする内部形状を独立に固定する必要はない。|src/control-server/persistence/human-gate-read-repository.ts:362、tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:863、tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:869: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|807|残す|不正なviewer IDや権限値を一覧queryに渡すと、可視範囲の制限が誤る可能性がある。クエリ前に拒否することを確認し、776行のProjectContext検証とは対象が異なる。|src/control-server/persistence/human-gate-read-repository.ts:182、src/control-server/persistence/human-gate-read-repository.ts:202、src/control-server/persistence/human-gate-read-repository.ts:293: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|816|残す|read portがINVALID_INPUTを返す場合に一覧・操作で400を維持し、書き込み前ならmutationしないことを確認する。書き込み後の再読取失敗では既に操作が実行済みである点も異なり、503を扱う853行だけでは代替できない。|src/app/api/projects/[projectId]/human-gates/route-implementation.ts:486、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:120、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:219: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|853|残す|DB例外や対象の異なる不正行を入力エラーと誤分類したり詳細を返したりすると、内部情報が漏れるか障害が隠れる。書き込み前の停止と書き込み後の再読取障害の双方を確認する。|src/control-server/persistence/human-gate-read-repository.ts:318、src/control-server/persistence/human-gate-read-repository.ts:362、src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts:210: 判定済み
- CASE|tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts|908|残す|ALLOWED応答のProject、利用者、操作、permissionVersionが要求と不整合でも通すと、異なる認可結果を用いた一覧取得につながる。異常な認可結果で後続readを呼ばないことを確認する。|src/app/api/projects/[projectId]/human-gates/route-implementation.ts:372、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:398、src/app/api/projects/[projectId]/human-gates/route-implementation.ts:466: 判定済み

## Findings

- 報告（未検証）: 削除可能とした415、493、507は内部のgetterまたはdescriptorの呼び出し順を固定する。493と507の観測可能な拒否・別名受理は、それぞれ報告中の近接ケースで確認できる。
- 報告（未検証）: 794の異なるGate IDに対する安全停止は、853がrepositoryからrouteまでを通して確認する。
- 報告（未検証）: 指定された22宣言は各1回報告した。要件への参照は提示されたspecリポジトリのrequirementsを指す。

## Follow-up

- なし

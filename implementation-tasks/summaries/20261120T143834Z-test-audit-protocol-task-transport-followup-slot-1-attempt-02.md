# test-audit-protocol-task-transport-followup 実行Summary

- Task: test-audit-protocol-task-transport-followup
- Worker: slot-1
- Attempt: 00478f06-8af2-4f32-8d80-0889dda2184a
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-20T14:38:34.652Z

## 実行結果

18件の登録を静的に確認した。ループ内の入力は独立した登録ではない。主要契約の観測、部分的な重複と検出上の欠陥を下記に整理した。指定commitとの作業ツリーの厳密な一致、および全候補テスト・動的参照の網羅的な照合は検証できていないため、完了ではなくpartialとする。実行・編集・ネットワーク接続は行っていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: tests/task-transport.test.ts、runner-api/task-transport.ts、関連entrypoint test、package.json、CIおよび指定範囲内の関連Ticket/要件を確認。テスト、build、CI、gitによるcommit一致検証は実行していない。

## Findings

- 報告（未検証）: 分類基準: A=重要契約等の固有検出、B=同じ入力境界・観測・故障を安定した別テストが検出、C=低価値の内部詳細、D=実行・検出の限界を別記、U=証拠不足。1登録中でも観測ごとに分類する。E/Fは安価な実境界の等価性・互換性と動的参照を立証できず付与しない。
- 報告（未検証）: CI選択: .github/workflows/ci.yml:38-39 はnpm test、package.json:60-65 はbuild、型検査、node --test tests/*.test.tsを指定する。静的な選択設定であり、このsnapshotやCIの実行成功は確認していない。テストはdist/runner-api/index.jsの実parser/serializerを直接呼ぶ単体境界で、HTTP・認証・DB・Runner実機を検証しない。Object.freeze、Error、JSON.stringify mockとProxyは人工的障害である。
- 報告（未検証）: 25 A/D: version 0でresultがfalse、throwing parserが固定Errorとなる。Object.freezeをthrowさせclaim resultがfalseになることも確認するが、freeze障害はmock。通常invalidに対する同じ安全Errorは219-223で別のingress境界なのでBではない。
- 報告（未検証）: 97 A、部分B: HTTPS_PULL、claim/messages文字列とendpoint map全体を比較。tests/boundary-entrypoints.test.ts:56-65は個別定数と同値を検証するがmap全体の観測がないため登録全体をBにしない。契約根拠 implementation-tasks/05-local-runner/tickets/AWOP-05-11-C0-task-transport-protocol.md:29,45。
- 報告（未検証）: 107 A/D: claimの正規化値、result成功値との一致、runnerIdのserialize、freeze、projectId追加拒否。Projectを配送先に選ばせない入力境界は同Ticket:30,47。serializeはrunnerIdしか比較せずwire全体を保証しない。
- 報告（未検証）: 128 A/D: CLAIMEDのstatus・kind・operationId、EMPTYとPAUSED全体、PAUSEDの欠落/未宣言reason拒否、CLAIMEDのstatus serialize、secondCommand拒否。claimExpiresAtの保存や不正時刻は直接assertしない。独立するresponse境界はrunner-api/task-transport.ts:696-716。
- 報告（未検証）: 182 A/D: 1登録内の一般kind 6入力 command/result/event/artifact/git-operation-report/heartbeat、ingress 5入力 result/event/artifact/git-operation-report/heartbeatをそれぞれkindとround-tripで検査。ingressはresult成功も検査しcommandをfalseと固定Errorで拒否。CLI availabilityはこのループに含まれず318/545で別観測。round-tripの両側が同じ正規化で値を落とす故障は検出できない。
- 報告（未検証）: 226 A/D: idle heartbeatのrepository/project/task/execution不在とrunner、scoped leaseの4 ID、repository不在のscoped leaseとrepositoryだけのidleを拒否、両者round-trip。182のidle round-tripはscopeの個別値・拒否を検査せず同等ではない。PayloadとenvelopeのID一致や実lease更新は未検査。
- 報告（未検証）: 318 A/D: CLI availabilityのkind、runner/session/generation値、payloadにそれらが無いこと、wire kind、外側とentriesのfreeze。bindingsの値を保持するparser契約を観測するが、認証・現在のsessionとの一致を検証していない。Ticket AWOP-09-19-C19-R1-D0-analysis-setup-api.md:29は現在のsession/generationに結びつく報告を要求。
- 報告（未検証）: 338 A/D: 1登録中 repositoryId、payload token、localPath、runnerIdの4入力を個別にthrows。463は一般resultの異なるpayload/外側境界でありCLI専用parserへの同入力ではない。例外型・理由、taskId等の全scope、値内容による秘密検出は未確認。
- 報告（未検証）: 380 A/D: 1登録に4組 command/commandId/resultId、result/resultId/commandId、event/eventId/artifactId、artifact/artifactId/eventId。各々ID欠落と他kind IDを拒否し正しいIDを受理。heartbeat+commandId拒否はrepository欠落とtask scope付きという別の不正も含むため、そのassert単独ではID拒否の原因を特定できない。
- 報告（未検証）: 417 D/U: 6入力 version=2、unexpected、projectId=undefined、digest不正、schemaVersion=2、payload.kind=eventはthrowsと固定Errorを確認。ただし各inputのenvelope(overrides)はresultIdを欠くため、該当検査を無効化しても別理由で拒否され得る。特にpayload.kind不一致はrunner-api/task-transport.ts:518-524のID検査前に止まる。accessor sessionIdとsymbol keyの2入力はmessage helperの有効なresultIdを維持しthrowsを検査するが理由は未検証。固定ErrorのnotMatch文字列は入力にも含まれず秘密漏洩の実証ではない。
- 報告（未検証）: 463 A/D: 1登録×10 field credential/token/rawLog/repositoryUrl/localPath/access_token/authToken/api_token/raw_log/local_path、各々top-levelとpayloadの計20入力でthrows。top-levelは閉じたフィールド集合、payloadは名前正規化・禁止suffixの異なる境界（runner-api/task-transport.ts:262-295,407-460）。ネストや任意秘密値の検出は示さない。
- 報告（未検証）: 494 A/D: command/resultのwireにoperationIdとdigestが残ることを検査、出力JSONに5語がないことも確認。182のround-tripだけでは同じserializer/parserによる共通の値欠落を見逃す。秘密語否定は秘密を含まない正常fixtureのみで、463の拒否の代替ではない。
- 報告（未検証）: 511 A/C/D: claimとingressの正常Proxy読み取り順はC候補、公開された順序契約の根拠は未確認。claim runnerId get例外→false、ingress payload token→false、descriptor例外は同一Errorを伝播、prototype例外→falseは異常分類の観測。603はdescriptorのclaim/response/commandとnested getを別入力で調べており、同じingress descriptor入力の等価代替とは限らない。Proxyは人工境界。
- 報告（未検証）: 545 U/D: entries空のCLI payloadでingress resultがCLI固有Errorをthrow、repositoryId追加はfalse、有効入力はok。runner-api/task-transport.ts:621,625-630,672-677から現挙動は確認できるが、通常の不正payload例外を予期外例外として扱い続けることの規範的根拠は未確認。338はthrowsのみでresult APIの分類を観測しない。
- 報告（未検証）: 556 U/C/D: global Errorをmockし、claim runnerId空/restoreGeneration=-1とenvelope schemaVersion=0、operationId空、digest不正、generation=-1、payload undefined、projectId/taskId/executionId/runnerId/resultId空の計12入力でfalse、Error構築0回。各拒否自体は有用でも、Error非生成の性能・公開互換性上の要件は未確認。故障注入は実Error実装ではない。
- 報告（未検証）: 578 C/D: claimのrunnerId/sessionId/restoreGeneration各nullで読み取り列がそれぞれversion+runnerId、+sessionId、+restoreGenerationまで、envelope operationId空でschemaVersion/operationIdまでとassert。正確な内部順序・短絡順の外部契約根拠は未確認。Proxy get観測であり実JSONの値の拒否以上の可搬性は示さない。
- 報告（未検証）: 603 U/D: 3 parser/result API claim/EMPTY response/commandでdescriptor throwの同一例外伝播、nested envelope get throwでingress false、command top-level get throwで同一例外伝播。runner-api/task-transport.ts:301-336,467-527,659-677が現在のcatch境界を説明するが、全ての非JSON Proxyの例外挙動を互換契約とする根拠は未確認。511とは入力境界と例外位置が一部異なる。
- 報告（未検証）: 621 U/D: JSON.stringifyがundefinedおよびthrowする2人工入力に対しclaim serializerが固定Error、前者のみError構築1回を確認。runner-api/task-transport.ts:719-731の障害変換は観察できるが、Error構築回数の公開価値・実際の到達性は未確認。通常wire入力による再現ではない。
- 報告（未検証）: 提案と未解決: 417の各変異にはresultIdを保持したベースを用いることで他の欠落IDによるマスクを排除できる。380のheartbeat ID拒否も他条件を有効化して切り分けることを推奨する。これは提案であり変更はしていない。指定commitと作業ツリーの一致、C候補の互換上の価値、545/556/603/621の仕様意図、およびB/E/F判定に必要な全代替・動的参照は未確定。

## Follow-up

- 指定commitの厳密なsnapshot照合と、必要に応じた全代替テスト・公開互換性・動的参照の読み取り専用調査を実施する。

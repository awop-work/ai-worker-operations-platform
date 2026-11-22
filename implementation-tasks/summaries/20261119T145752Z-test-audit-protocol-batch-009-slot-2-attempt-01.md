# test-audit-protocol-batch-009 実行Summary

- Task: test-audit-protocol-batch-009
- Worker: slot-2
- Attempt: 972408e1-d859-44da-a7a1-9e0b7058cf28
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-19T14:57:52.069Z

## 実行結果

静的調査で対象ファイルの77宣言を確認した。いずれもトップレベルで各1件を登録し、ループによるテスト登録はないため、登録予定数も77件。Cを5件、比較証拠不足のためUを72件とした。対象外テストとの十分な比較と要件照合が未完了のため、最終的なA–F分類は未確定。

## 変更Path

- なし

## 検証

- 静的閲覧: tests/runner-protocol-contract.test.ts、package.json、.github/workflows/ci.yml: 全3080行とCI実行入口を閲覧。テスト実行なし。
- 静的検索: tests内のrunner parser参照: 対象以外にも関連テストが存在することを確認したが、同一境界・故障の網羅比較は未完了。

## Findings

- 報告（未検証）: 対象は以下すべて tests/runner-protocol-contract.test.ts。行番号はテスト宣言位置。各ループはテスト関数の内部で複数の入力・assertionを実行するもので、別のruntime testを登録しない。動的登録パラメータはなし。
- 報告（未検証）: 63 U: 初期分析claimのsession・project・repository・operation scopeの受理/拒否とfreeze、配列・Date scope受理。261 U: COMMIT/PUSH/DRAFT_PRそれぞれのcommand/result成功とfreeze。277 U: PUSHのSAFE_STOPPEDとreason保持。301 U: version、operation、余分なfield、ID、branch拒否。317 U: resultとcommandのproject/repository/task/snapshot/digest/operation/commit束縛拒否。
- 報告（未検証）: 345 U: 公開runner entrypointのDRAFT_PR結果とserialize。372 U: PR URLのHTTPS、資格情報、番号、query、fragment、path制約。439 U: finalizer v1のcommand/result/delivery拒否。464 U: claim request/responseのrunner/session/generation束縛とversion・余分field拒否。503 U: EMPTY/PAUSEDと不明reason拒否。535 U: deliveryのcommand/result、session/generationとresult identity検証。560 U: ACCEPTED/DUPLICATE/REJECTED、session/result/operation束縛。
- 報告（未検証）: 610 U: 初期分析のID、snapshot、能力、serialize、秘匿field不在。644 U: RECEIVED/DUPLICATE/SAFE_STOPPEDと既存Map snapshot保持。705 U: 同一binding replay、新規binding、変更payloadとMap snapshot拒否。768 U: 初期分析commandのformat・capability・snapshotとresultのcross-binding拒否。
- 報告（未検証）: 866 U: conversation text長・空白・制御文字とrevision整数境界。881 U: 8種operationのprimitive不正に対するcommand/result parseとINVALID_FORMAT、payload freeze。911 U: taskIds配列の形・長さ・要素拒否、512受理、getter読み順とfreeze。940 C: REQUEST_MESSAGEとINITIAL_TASK_PLANの不正primitive時に後続getterを読まないことと正常時の例外伝播；主眼は内部読み順。965 U: 6種JSON payloadのtext拒否とresult/delivery分類、choice長1024/1025と制御文字。999 C: 不正な先頭choiceで次のgetterを読まない内部short-circuit。1013 U: payload recordとchoicesの配列形・最大32・accessor・例外。
- 報告（未検証）: 1044 U: 不正result text/decisionの分類とparse例外。1073 U: result format・identity mismatchとhostile descriptor例外の分類。1105 U: 不正commandをresultより先に拒否、validator分類と例外。1188 U: request-onlyのnull contract pair、operation別受理、読み順と変化するgetter；公開受理境界と内部順序が混在。1252 U: SPECIFICATION_CHANGE/INDEPENDENT_CONFLICTについて8種類のcontract/map/evidence条件をそれぞれ検査。1294 C: 3 decisionについてproposal/evidence/basis getterの評価順・例外優先順位を計測；一部にdraft contractの受理差も含むため分割前提。1349 U: invalid factsのINVALID_FORMATとproposal/basis未読。1369 U: facts/basisのcode形式・長さ拒否と配列読み順。1398 U: request/review両箇所のproject ID不正についてparser、validator、deliveryの分類。1427 U: unsafe target拒否とdescriptor例外、読み順。
- 報告（未検証）: 1457 U: intake contextのproject/versionとREQUESTER権限、legacy PLANNING受理。1476 U: proposalのstatus/operation/decision/actor権限と読取順。1518 U: duplicate Request answerのquestion相関、safe stopとspecification answerの例外。1534 U: authenticated commandに対するresolved question/sequence相関とaccessor拒否。1554 U: PAYLOAD_INVALID metadataの4 codeと許可field、未知情報・他status・accessor拒否。1576 U: WEB requesterとCLI planningのentryPoint、actor、contract scope。1605 U: conversation recordのprototype・field・accessor拒否とdescriptor例外。1632 U: 4つのvalidator/parser値一致、例外、nested command/resultとrestoreGenerationの分類優先度。
- 報告（未検証）: 1689 U: 3種delivery envelopeのsession ID境界、version、field、generationとgetter例外・順序。1726 C: command/result deliveryでouter/nested fieldの読取順を詳細固定；1632でもnull nested、invalid generation/versionの同じ公開エラー優先順位を検査するが、このテスト固有のgetter例外・配列順は内部詳細。1757 U: 7種conversation operation payload受理。1793 U: SPECIFICATION_INTENT_REVIEWのcommand拒否。1804 U: approval result束縛、replay、delivery duplicate、serialize、request応答。1868 U: delivery responseの3 status、serialize、ID、reasonとcommand束縛、replay判定。1905 U: delivery response getter順と例外変換；parser/serializerの異なる公開例外も含むため単純にCとは未確定。1932 U: actor/identityの不正拒否、result/delivery分類と読み順。1977 U: contract version/identity primitive拒否、getter読取回数と動的operation。
- 報告（未検証）: 2009 U: version・identity・actor・payload拒否、key再利用とcross-project result。2050 U: SAFE_STOPPEDに成功payloadを許さずstale reasonを保持。2080 U: specification review resultとdeliveryの構造化evidence保持。2119 U: specification review identity不正時のresult/delivery分類。2140 U: review schema・request version・secret候補・矛盾evidence拒否。2227 U: INTENT_UNKNOWNとASK_REQUESTER保持。
- 報告（未検証）: 2310 U: CLI RECEIVE/RESUME、clientとprevious execution。2334 U: CLI同一operation replay、新operation、変更identity/action拒否。2356 U: RESUME replayとpreviousExecution変更拒否。2371 U: CLI identifier/version/client/action/kind拒否。2391 U: CLI result、worker/decision notification、publicState/CLI content、execution束縛。2517 U: CLI Task read request/result、eligibilityとserialize；実際の永続状態非変更は実行していない。2552 U: CLAUDE_CODEと空task一覧。2568 U: read resultのstate、display、eligibility、extra field拒否。2628 U: authenticated queryのuser/project/binding/session/generation/operation束縛。2649 U: read拒否reasonの許可範囲とtask payload不在。2689 U: CLI availability両client、session情報不在、serialize/freeze。2714 U: 未知client/status、余分field、秘匿データ拒否。
- 報告（未検証）: 2778 C: command/result kind、payload、proposalの不正値に対するgetter順の固定；拒否assertionもあるが主たる差分は内部順序。2826 U: approved proposalのresult-only、legacy approval、receipt、delivery、serialization。2845 U: proposalのstatus/placement、approval digest、stale identity拒否。2873 U: proposal evidence scope、重複、上限、task DAG欠陥、accessor拒否。2909 U: impact結果serializeと元のauthenticated Map snapshotへの参照束縛、分類とエラー。2958 U: intake context/decisionとcommand束縛、legacy text。2986 U: request messageのquestionId拒否、answerのquestion相関とlegacy受理。3030 U: proposalの256件・8192文字・512文字等の許容上限と省略依存関係。3046 U: 公開package entrypointのplanned impact保持、深いfreezeとコピー、invalid impactおよびlegacy省略互換。
- 報告（未検証）: 主分類カウント: A=0、B=0、C=5、D=0、E=0、F=0、U=72。Uは価値がないという判定ではなく、他テストとの重複・独自性と要件を十分比較できなかったことを意味する。Cにも公開境界のassertionが混在しうるため、削除ではなくassertion単位の見直しを提案する。B/Eの代替テストは確定していない。Fの互換性・動的参照も十分調査していない。
- 報告（未検証）: CI静的根拠: package.json:60-65のnpm testはbuild、型テスト後に node --test --experimental-strip-types tests/*.test.ts を実行し、対象ファイルがglobに一致する。.github/workflows/ci.yml:3-7,16-19,38-39はpull_requestとmainへのpushでself-hosted runner上のnpm testを指定し、対象固有のskip条件は見当たらない。実行状況とテスト価値は別軸で重なり得る；CI設定があることは実行成功を証明しない。Dとする根拠は得られていない。
- 報告（未検証）: トップレベルtestは77個。例えば261のoperation=[COMMIT,PUSH,DRAFT_PR]、1252の8 evidence行×2 decision、1554の4 code×3 metadata形、3046の複数plannedImpact入力は各1登録内の反復であり、追加の登録ケースではない。各入力配列は該当行のソースで確認できる。
- 報告（未検証）: 基準コミット: .git/refs/heads/mainは81074ac10f0502472cc7f7ffb7597814b71e4a0d。作業ツリー差分は確認できていないため、ファイル内容がそのコミットと完全一致するとは断定しない。

## Follow-up

- Uの72件について、関連テストと正式要件を照合し、同一入力境界・観測結果・故障を検出する代替の有無を確認する。
- 作業ツリーと基準コミットの差分を読み取り専用で確認し、必要なら対象snapshotを固定する。

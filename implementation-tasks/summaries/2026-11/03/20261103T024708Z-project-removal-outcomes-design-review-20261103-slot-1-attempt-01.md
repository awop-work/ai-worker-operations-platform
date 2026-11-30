# project-removal-outcomes-design-review-20261103 実行Summary

- Task: project-removal-outcomes-design-review-20261103
- Worker: slot-1
- Attempt: b0298361-d779-4395-a8e7-3b1647c18c9a
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-03T02:47:08.403Z

## 実行結果

HEADと現在のProject removal契約を比較した。入力アクセス失敗を内部の明示的な結果値として伝播し、公開parserとserializerで別々に変換すれば、例外の内容を判定せずに安全性と元のserializer分類を保てる。

## 変更Path

- なし

## 検証

- git diff HEAD -- browser-api/project-removal-contract.ts browser-api/project-removal-snapshot.ts tests/project-removal-contract.test.ts: 差分を読み取り専用で確認。テスト実行は禁止されているため実施していない。
- git show HEAD:browser-api/project-removal-contract.ts; git show HEAD:browser-api/project-removal-snapshot.ts: HEADの検証順序、catch範囲、serializerの分類を確認。

## Findings

- 報告（未検証）: 観測: HEADの両strictRecordは、型・null・Array.isArray、getPrototypeOf、ownKeys、キーと必須項目、各キーのdescriptorの順に確認する。getPrototypeOf／ownKeysの例外、形状不正、descriptorが存在しない・data descriptorでない場合はinvalid contract。descriptor取得の例外と、取り消し済みProxyのArray.isArray例外はその外に漏れる。通常の非契約例外ならHEAD serializerはserialization failureに変換し、公開parserは元の例外を漏らす。現在はどちらもinvalid contractに変換する。[contract](../../[local path omitted]
- 報告（未検証）: 観測: HEADのrequestは初回strictRecord後、version、operation、projectId、expectedProjectVersion、分岐別strictRecord、projectNameまたはparticipantId・expectedParticipantVersion・participantDisplayNameの順。resultはversion、operation、status、projectId、分岐別strictRecord、その後participantId、hasOwn検査、reasonCodeを分岐に応じて読む。projectIdのget例外だけはparseProjectIdと同じcatch内なのでinvalid field: projectId。その他のgetおよびObject.hasOwnのdescriptor trap例外は公開parserから漏れ、通常の非契約例外ならserializerでserialization failureとなる。現在はprojectId以外のgetとhasOwnの例外をinvalid contractにする。[contract](../../[local path omitted]
- 報告（未検証）: 観測: HEAD snapshotは初回strictRecord、version、operationのDELETE比較、必要ならoperationをもう一度読んでPARTICIPANT比較、分岐別strictRecord、projectId取得・検証、request構築の順。最初のversion／operationのget例外は通常serializerでserialization failure、公開parserでは漏れる。最初のprojectId取得例外はinvalid field: projectId。次にrequest構築のためversion、operation、projectId、projectVersion、分岐固有フィールドを左から再取得し、この構築中の通常の例外はsnapshot自身のcatchでinvalid contractになる。その後request parserによる正当なfield failureはそのfieldを維持する。現在は最初のversion／operation getもinvalid contractに変わった。[snapshot](../../[local path omitted]
- 報告（未検証）: 観測: HEAD serializerはparserの契約エラーを再送出し、それ以外とJSON.stringify失敗／undefinedをserialization failureにした。HEAD deserializerもJSON.parse後のparser契約エラーを維持し、それ以外をserialization failureにした。現在はparseをJSON処理のcatch外に置く。[contract](../../[local path omitted]
- 報告（未検証）: 提案: 両ファイルの内部処理で、信頼できるdiscriminated union、例えばsuccess(value)、invalid(field?)、accessFailureを返す。strictRecordはArray.isArray、prototype、ownKeys、descriptorを個別にcatchし、前二者のtrapはinvalid、descriptor例外とrevoked ProxyのArray.isArray例外はaccessFailureとする。通常の形状不正はinvalid。readFieldとhasOwnFieldも例外内容を読まずaccessFailureを返す。descriptorから値をコピーせず、既存の再検査・get回数と順序を維持する。
- 報告（未検証）: 提案: contract内のoperation、opaqueIdentifier、displayName、expectedVersion、parseRequestRecord、parseResultRecordと内部request／result parserを結果値で合成する。projectIdのgetとparseProjectIdだけは、それぞれの失敗をinvalid(projectId)へ明示変換する。公開parse／createはinvalidを対応する固定Error、accessFailureを安全な固定invalid contract Errorにする。serializerは同じ内部parserを直接呼び、invalidは固定のfield／contract Error、accessFailureは固定serialization Errorにする。成功後のJSON.stringify例外／undefinedもserialization Errorとする。parseProjectRemovalResultForRequestはrequestを先に検証し、次にresult、最後に既存の一致検査を行う。
- 報告（未検証）: 提案: snapshotのnormalizeSnapshotは初期getのaccessFailureをそのまま返し、最初のprojectId get／検証失敗はinvalid(projectId)へ変換する。request構築に伴う後続getのaccessFailureはinvalid()へ変換してから、内部request parserの結果を直接合成する。後続getを全て順番に完了してからrequestを検証し、expectedProjectVersion等の元のfield名を保持する。snapshotの公開parserとserializerはcontractと同じ境界変換を使う。内部request parserをsnapshotから使うための非公開共有は、公開entrypointを増やさない範囲で行う。
- 報告（未検証）: 提案: deserializerは非文字列・JSON.parse失敗をserialization failure、成功した値を内部parserに渡しinvalidを固定Errorにする。JSON.parse由来の通常の値には入力Proxy trapがないが、内部accessFailureはserializerと同様にserialization failureへ変換しておく。返された値や例外のmessage、cause、identity、プロパティを分類に使わない。
- 報告（未検証）: 提案する対象テスト: request／result／snapshotの両分岐で、初回と分岐別strictRecordのdescriptor trap、取り消し済みProxy、prototype／ownKeys trap、各段階のget、resultのhasOwn trapを選択的・回数指定で発火させ、parserの安全な固定Errorとserializerの元の分類を別々に確認する。projectIdの最初のgetだけfield、snapshotの後続request構築getはcontract、その他の未捕捉getはserializationとなること、先行する不正値が後続trapより優先することも検証する。通常の不正field、accessor descriptor、JSON不正、正常なround trip、request/result mismatchも維持する。現行の一律invalid contractを期待するProxyテストは分類別に更新する。[tests](../../[local path omitted]
- 報告（未検証）: 限界: HEADは外部から投げられた契約エラーを偽装した値まで識別して再送出し得た。これを再現すると禁止された例外内容による判定と情報漏出につながるため再現しない。またHEADの公開parserによる生の例外漏出も再現しない。複数回のgetを行う既存順序を維持するため、状態を変えるProxyが異なる値を返す挙動自体は残る。要件§4.6は削除の安全性と部分削除の禁止を定めるが、例外分類の詳細は規定していない。[requirements](../../[local path omitted]

## Follow-up

- なし

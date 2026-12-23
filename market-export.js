'use strict';

// Standalone browser export for GitHub Pages. Excel packages are ZIP files.
// Store the small XML parts uncompressed, so no CDN, upload or server is needed.
const MarketExport = (() => {
    const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const packageNS = 'http://schemas.openxmlformats.org/package/2006';
    const sheetNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const drawingNS = 'http://schemas.openxmlformats.org/drawingml/2006';
    const xml = value => String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')
        .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    function checksum(data) {
        let crc = -1;
        for (const byte of data) {
            crc ^= byte;
            for(let i=0;i<8;i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
        return (crc ^ -1) >>> 0;
    }
    function archive(parts) {
        const encode = new TextEncoder();
        const result = [], directory = [];
        let offset = 0, size = 0;
        // Little-endian local file headers and central directory entries.
        for(const [path,body] of Object.entries(parts)) {
            const name = encode.encode(path), bytes = encode.encode(body);
            const file = new Uint8Array(30), head = new DataView(file.buffer);
            head.setUint32(0,0x04034b50,true);
            head.setUint16(4,20,true);
            head.setUint16(12,33,true);
            head.setUint32(14,checksum(bytes),true);
            head.setUint32(18,bytes.length,true);
            head.setUint32(22,bytes.length,true);
            head.setUint16(26,name.length,true);
            const record = new Uint8Array(46), view = new DataView(record.buffer);
            view.setUint32(0,0x02014b50,true);
            view.setUint16(4,20,true);
            record.set(file.slice(4),6);
            view.setUint32(42,offset,true);
            directory.push(record,name);
            result.push(file,name,bytes);
            offset += file.length + name.length + bytes.length;
            size += record.length + name.length;
        }
        const end = new DataView(new ArrayBuffer(22));
        end.setUint32(0,0x06054b50,true);
        for (const at of [8,10]) end.setUint16(at,directory.length/2,true);
        end.setUint32(12,size,true);
        end.setUint32(16,offset,true);
        return new Blob([...result,...directory,end.buffer], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    }
    function rels(entries) {
        return `<Relationships xmlns="${packageNS}/relationships">${entries.map(([type,target],i) =>
            `<Relationship Id="rId${i+1}" Type="${office}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
    }
    const styles = `<styleSheet xmlns="${sheetNS}">
        <numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;£&quot;#,##0.00"/></numFmts>
        <fonts count="3"><font><sz val="10"/><color rgb="FF1B2B3A"/><name val="Calibri"/></font>
            <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
            <font><b/><sz val="15"/><color rgb="FF162A3D"/><name val="Calibri"/></font></fonts>
        <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
            <fill><patternFill patternType="solid"><fgColor rgb="FF18324A"/><bgColor indexed="64"/></patternFill></fill></fills>
        <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
        <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
        <cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
            <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/>
            <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
            ${[164,10,3,4].map(id=>`<xf numFmtId="${id}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`).join('')}</cellXfs>
        <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

    const headingRow = 21;
    const first = headingRow + 1;
    const stringCell = (cell,content,style=0) => `<c r="${cell}" s="${style}" t="inlineStr"><is><t>${xml(content)}</t></is></c>`;
    const numCell = (cell,value,style=0) => value == null ? '' : `<c r="${cell}" s="${style}"><v>${value}</v></c>`;
    function sheet(rows,location,week) {
        const headers = ['Rank','Company','AI / 5','Avg price','Reputation','Lines','Last week','Share','Total units','Revenue','Market value','Quality / 100'];
        const widths = [9,36,10,16,15,10,14,13,16,20,20,16];
        const last = first + rows.length - 1;
        const data = rows.map((r,i) => {
            const n = first+i;
            const total = `SUM($G$${first}:$G$${last})`;
            return `<row r="${n}" ht="19" customHeight="1">
                ${numCell('A'+n,r.rank)}${stringCell('B'+n,r.name + (r.player ? ' (you)' : ''))}
                ${numCell('C'+n,r.difficulty)}${numCell('D'+n,r.averagePrice,3)}${numCell('E'+n,r.reputation,6)}
                ${numCell('F'+n,r.lines)}${numCell('G'+n,r.lastSold,5)}
                <c r="H${n}" s="4"${r.share == null ? ' t="str"' : ''}><f>IF(${total}=0,"",G${n}/${total})</f><v>${r.share == null ? '' : r.share/100}</v></c>
                ${numCell('I'+n,r.unitsSold,5)}${numCell('J'+n,r.revenue,3)}${numCell('K'+n,r.score,3)}${numCell('L'+n,r.quality,6)}</row>`;
        }).join('');
        return `<worksheet xmlns="${sheetNS}" xmlns:r="${office}">
            <sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews>
            <cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>
            <sheetData>
                <row r="2" ht="26" customHeight="1">${stringCell('A2','VentureEmpire market map  /  ' + location + '  /  Week ' + week,2)}</row>
                <row r="3">${stringCell('A3','Quality out of 100 (horizontal) and average list price in pounds (vertical). Share uses last week’s unit sales. Companies without listings are omitted from the plot.')}</row>
                <row r="${headingRow}" ht="22" customHeight="1">${headers.map((s,i)=>stringCell(String.fromCharCode(65+i)+headingRow,s,1)).join('')}</row>
                ${data}
            </sheetData><autoFilter ref="A${headingRow}:L${last}"/>
            <mergeCells count="2"><mergeCell ref="A2:L2"/><mergeCell ref="A3:L3"/></mergeCells>
            <drawing r:id="rId1"/></worksheet>`;
    }

    function chart(rows) {
        const palette = ['3E67B4','DD8143','955DB5','178C91','C14F7E','52637F','BD9A31','5466D0'];
        function values(col,start,points) {
            const end = start + points.length - 1;
            return `<c:numRef><c:f>Market!$${col}$${start}:$${col}$${end}</c:f>
                <c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${points.length}"/>
                ${points.map((n,i)=>n == null ? '' : `<c:pt idx="${i}"><c:v>${n}</c:v></c:pt>`).join('')}</c:numCache></c:numRef>`;
        }
        // Excel limits series counts. Group very large fields into one
        // scatter series, while retaining all the individual rows below.
        const series = (group,index,start,title,colour) => `<c:ser>
            <c:idx val="${index}"/><c:order val="${index}"/><c:tx><c:v>${xml(title)}</c:v></c:tx>
            <c:spPr><a:ln><a:noFill/></a:ln></c:spPr>
            <c:marker><c:symbol val="circle"/><c:size val="9"/><c:spPr><a:solidFill><a:srgbClr val="${colour}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:marker>
            <c:xVal>${values('L',start,group.map(r=>r.quality))}</c:xVal>
            <c:yVal>${values('D',start,group.map(r=>r.averagePrice))}</c:yVal><c:smooth val="0"/></c:ser>`;
        const plot = rows.length > 16 ? series(rows,0,first,'Market','3869AF') :
            rows.map((r,i) => r.averagePrice == null ? '' :
                series([r],i,first+i,r.name + (r.player ? ' (you)' : ''),r.player ? '4F9418' : palette[i%palette.length])).join('');
        const axis = (x,id,cross) => `<c:valAx><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/>${x?'<c:max val="100"/>':''}<c:min val="0"/></c:scaling>
            <c:delete val="0"/><c:axPos val="${x?'b':'l'}"/><c:majorGridlines/>
            <c:numFmt formatCode="${x?'0':'&quot;£&quot;#,##0'}" sourceLinked="0"/><c:tickLblPos val="nextTo"/>
            <c:crossAx val="${cross}"/><c:crosses val="autoZero"/><c:crossBetween val="midCat"/></c:valAx>`;
        return `<c:chartSpace xmlns:c="${drawingNS}/chart" xmlns:a="${drawingNS}/main">
            <c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/><c:scatterChart><c:scatterStyle val="marker"/>
            ${plot}<c:axId val="1"/><c:axId val="2"/></c:scatterChart>
            ${axis(true,1,2)}${axis(false,2,1)}</c:plotArea>
            <c:legend><c:legendPos val="r"/><c:layout/><c:overlay val="0"/></c:legend>
            <c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
    }
    const corner = (col,row) => `<xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff>`;
    const drawing = `<xdr:wsDr xmlns:xdr="${drawingNS}/spreadsheetDrawing" xmlns:a="${drawingNS}/main">
        <xdr:twoCellAnchor><xdr:from>${corner(0,4)}</xdr:from><xdr:to>${corner(11,19)}</xdr:to>
        <xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Market position"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>
        <xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>
        <a:graphic><a:graphicData uri="${drawingNS}/chart"><c:chart xmlns:c="${drawingNS}/chart" xmlns:r="${office}" r:id="rId1"/></a:graphicData></a:graphic>
        </xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`;
    function build(rows,location,week) {
        const types = {
            'workbook':'spreadsheetml.sheet.main', 'styles':'spreadsheetml.styles',
            'worksheets/sheet1':'spreadsheetml.worksheet','drawings/drawing1':'drawing','charts/chart1':'drawingml.chart'
        };
        return archive({
            '[Content_Types].xml': `<Types xmlns="${packageNS}/content-types">
                <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>
                ${Object.entries(types).map(([path,type])=>`<Override PartName="/xl/${path}.xml" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`).join('')}</Types>`,
            '_rels/.rels': rels([['officeDocument','xl/workbook.xml']]),
            'xl/workbook.xml': `<workbook xmlns="${sheetNS}" xmlns:r="${office}"><sheets><sheet name="Market" sheetId="1" r:id="rId1"/></sheets></workbook>`,
            'xl/_rels/workbook.xml.rels':rels([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]),
            'xl/styles.xml':styles,
            'xl/worksheets/sheet1.xml':sheet(rows,location,week),
            'xl/worksheets/_rels/sheet1.xml.rels':rels([['drawing','../drawings/drawing1.xml']]),
            'xl/drawings/drawing1.xml':drawing,
            'xl/drawings/_rels/drawing1.xml.rels':rels([['chart','../charts/chart1.xml']]),
            'xl/charts/chart1.xml':chart(rows)
        });
    }
    return {build};
})();
if (typeof module !== 'undefined') module.exports = MarketExport;

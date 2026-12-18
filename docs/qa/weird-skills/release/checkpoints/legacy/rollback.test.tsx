// @vitest-environment jsdom
import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {afterEach,beforeEach,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import Main from '@main-game'; import Candidate from '@qa-game';
const fixtures=JSON.parse(readFileSync('native.json','utf8'));
const rec=id=>JSON.stringify(fixtures.find(x=>x.id===id).save);
const key='co-vua:weird-chung-may';
const populate=raw=>localStorage.setItem(key,raw);
const read=()=>localStorage.getItem(key);
const board=()=>screen.getAllByRole('gridcell').map(c=>c.getAttribute('aria-label')).sort();
const status=()=>screen.getByRole('status').textContent;
const extra=()=>screen.queryByRole('button',{name:'Bỏ nước đi thêm'});
const warning=()=>screen.queryByText(/Ván đã lưu không tương thích với luật thẻ bài hiện tại/);
beforeEach(()=>{localStorage.clear();HTMLDialogElement.prototype.showModal??=function(){this.setAttribute('open','')};HTMLDialogElement.prototype.close??=function(){this.removeAttribute('open')}});
afterEach(cleanup);
for(const seed of [7,8,9]){
it('Ice '+seed+': main -> candidate warns without overwrite -> rollback opens identical 64 squares and turn',()=>{
 const raw=rec('ice-v3-'+seed);populate(raw); render(<Main/>);
 const orig=board();expect(orig.length).toBe(64); const turn=status();expect(read()).toBe(raw);cleanup();
 render(<Candidate/>);expect(warning()).toBeTruthy();expect(screen.queryByRole('gridcell')).toBeNull();expect(read()).toBe(raw);expect(localStorage.getItem(key+':archive:v1')).toBeNull();cleanup();
 render(<Main/>);expect(board()).toEqual(orig);expect(status()).toBe(turn);expect(warning()).toBeNull();expect(read()).toBe(raw);
});
}
it('Force Castle: original pending opens; candidate passes once; reload and rollback retain pass and black turn',()=>{
 const raw=rec('castle-v2-pending');populate(raw);render(<Main/>); const orig=board();expect(status()).toBe('Lượt Trắng');expect(extra()).toBeTruthy();cleanup();
 render(<Candidate/>);expect(board()).toEqual(orig);expect(status()).toBe('Lượt Trắng');expect(extra()).toBeTruthy();expect(read()).toBe(raw);
 fireEvent.click(extra());const after=read();expect(JSON.parse(after).moves).toEqual(JSON.parse(rec('castle-v2-pass')).moves); expect(status()).toBe('Lượt Đen');expect(extra()).toBeNull();const done=board();cleanup();
 for(const Component of [Candidate,Main]){render(<Component/>);expect(status()).toBe('Lượt Đen');expect(extra()).toBeNull();expect(board()).toEqual(done);expect(read()).toBe(after);cleanup();}
});
for(const rule of [2,3]) for(const n of [0,1,3]) it('Fog paid card r'+rule+' stage '+n+': both UI restore identical board, turn and hand',()=>{
 const raw=rec('fog-r'+rule+'-'+n);populate(raw);let baseline;for(const Component of [Main,Candidate,Main]){
 render(<Component/>);expect(warning()).toBeNull();const squares=board();expect(squares).toHaveLength(64);
 if(n===1)expect(squares.find(x=>x.startsWith('e3 '))??squares.find(x=>x.startsWith('e3'))).toMatch(/sương dày/);
 const hand=screen.getByLabelText('Bài trên tay');const cards=[...hand.querySelectorAll('.wc-card')].map(el=>el.getAttribute('aria-label')??el.textContent);expect(cards.length).toBeGreaterThan(0);
 const rendered={squares,turn:status(),cards};if(baseline)expect(rendered).toEqual(baseline);else baseline=rendered;expect(read()).toBe(raw);cleanup();}
});

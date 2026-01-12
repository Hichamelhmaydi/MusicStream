import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LibraryFilters } from './library-filters';

describe('LibraryFilters', () => {
  let component: LibraryFilters;
  let fixture: ComponentFixture<LibraryFilters>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LibraryFilters]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LibraryFilters);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

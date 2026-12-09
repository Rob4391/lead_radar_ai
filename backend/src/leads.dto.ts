import { IsArray, IsIn, IsNotEmpty, IsOptional, IsString, IsUrl, Matches, MaxLength } from 'class-validator';

const DRAFT_FIELDS = ['coldEmail', 'linkedinMessage', 'whatsappMessage', 'proposal'] as const;

export class EditLeadDraftDto {
    @IsIn(DRAFT_FIELDS)
    field!: typeof DRAFT_FIELDS[number];

    @IsString() @Matches(/\S/, { message: 'Draft cannot be blank.' }) @MaxLength(20000)
    text!: string;
}

export class CollectLeadsDto {
    @IsString() @IsNotEmpty() @MaxLength(80)
    city!: string;

    @IsString() @IsNotEmpty() @MaxLength(80)
    category!: string;
}

export class ScoreLeadsDto {
    @IsOptional() @IsString() @MaxLength(80)
    city?: string;

    @IsOptional() @IsString() @MaxLength(80)
    category?: string;
}

export class CreateLeadDto {
    @IsOptional() @IsString() @MaxLength(200) name?: string;
    @IsOptional() @IsString() @MaxLength(40) phone?: string;
    @IsOptional() @IsUrl({ require_protocol: true, protocols: ['http', 'https'] }) website?: string;
    @IsOptional() @IsArray() @IsString({ each: true }) emails?: string[];
    @IsOptional() @IsArray() @IsString({ each: true }) urls?: string[];
    @IsOptional() @IsArray() @IsString({ each: true }) titles?: string[];
    @IsOptional() @IsString() @MaxLength(80) city?: string;
    @IsOptional() @IsString() @MaxLength(80) category?: string;
}

export class UpdateStatusDto {
    @IsIn(['NEW', 'CONTACTED', 'REPLIED', 'WON', 'LOST'])
    status!: 'NEW' | 'CONTACTED' | 'REPLIED' | 'WON' | 'LOST';

    @IsOptional() @IsString() @MaxLength(5000)
    notes?: string;
}
